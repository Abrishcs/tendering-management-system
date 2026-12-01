const express = require('express');
const Bid = require('../models/Bid');
const Tender = require('../models/Tender');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// List all bids
// Public list (simplified)
// List all bids (Secured & Filtered)
router.get('/', protect, async (req, res) => {
  try {
    let query = {};

    // 1. Bidders: See only their own bids
    if (req.user.role === 'bidder') {
      query.bidderId = req.user._id;
    }
    // 2. Evaluators (Finance, Committee, Technical): Only see bids for CLOSED tenders (Sealed Bid Principle)
    else if (['finance_officer', 'tender_committee', 'technical_evaluator'].includes(req.user.role)) {
      // Find all closed tenders (Explicitly closed OR Expired by date OR Awarded)
      const now = new Date();
      const closedTenders = await Tender.find({
        $or: [
          { status: 'closed' },
          { status: 'awarded' },
          { closingDate: { $lte: now } }
        ]
      });

      let allowedTenderIds = [];
      if (req.user.role === 'technical_evaluator') {
        // Technical Evaluators see all bids for closed tenders immediately
        allowedTenderIds = closedTenders.map(t => t._id);
      } else {
        // Finance and Committee only see bids AFTER the technical evaluator has finished (submitted report)
        allowedTenderIds = closedTenders
          .filter(t => t.technicalReport?.status === 'submitted')
          .map(t => t._id);
      }

      query.tender = { $in: allowedTenderIds };

      // Additional filtering for Finance Officer (only see passed bids)
      if (req.user.role === 'finance_officer') {
        query.technicalStatus = 'technical_pass';
      }
    }
    // 3. Admin / Purchasing Officer: Can see all bids (for administrative oversight)

    const bids = await Bid.find(query).populate('tender', 'title status category');
    res.json({ success: true, data: bids });
  } catch (err) {
    console.error('[BID API] Error fetching bids:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Get my bids (for mobile app compatibility)
router.get('/my-bids', protect, async (req, res) => {
  try {
    // Only return bids for the authenticated user
    const bids = await Bid.find({ bidderId: req.user._id }).populate('tender', 'title status');
    res.json({ success: true, data: bids });
  } catch (err) {
    console.error('[BID API] Error fetching my bids:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Place new bid
router.post('/', protect, async (req, res) => {
  console.log('[BID API] Received bid payload:', JSON.stringify(req.body, null, 2)); // DEBUG LOG
  try {
    const payload = { ...req.body };

    // Set bidderId from authenticated user
    payload.bidderId = req.user._id;
    if (!payload.bidderName) {
      payload.bidderName = (req.user.profile && req.user.profile.fullName) || req.user.username || 'Mobile User';
    }

    // Map Android fields to schema fields if necessary
    if (payload.proposal && !payload.proposalDocument) {
      payload.proposalDocument = payload.proposal;
    }
    if (payload.warrantyPeriod && !payload.warranty) {
      payload.warranty = payload.warrantyPeriod + " months";
    }

    // Validate required fields
    if (!payload.tender) {
      console.error('[BID API] Missing tender field');
      return res.status(400).json({ success: false, message: 'Tender ID is required', error: 'Missing tender field' });
    }
    // Check if user has already bid on this tender
    const existingBid = await Bid.findOne({ tender: payload.tender, bidderId: req.user._id });
    if (existingBid) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a bid for this tender. You can update your existing bid instead.',
        error: 'Duplicate bid submission'
      });
    }

    // Check for payment if bidder
    if (req.user.role === 'bidder') {
      const Payment = require('../models/Payment');
      const payment = await Payment.findOne({
        bidderId: req.user._id,
        tenderId: payload.tender,
        purpose: 'document_download_fee',
        status: 'approved'
      });

      if (!payment) {
        return res.status(403).json({
          success: false,
          message: 'Payment of ETB 50 is required before placing a bid for this tender.',
          requiresPayment: true
        });
      }
    }

    if (!payload.proposedAmount) {
      console.error('[BID API] Missing proposedAmount field');
      return res.status(400).json({ success: false, message: 'Proposed amount is required', error: 'Missing proposedAmount field' });
    }

    console.log('[BID API] Creating bid with payload:', payload);
    const bid = await Bid.create(payload);
    console.log('[BID API] Bid created successfully:', bid._id);

    // Notify purchasing officers about new bid
    try {
      const { notifyPurchasingOfficers, createNotification } = require('../utils/notificationHelper');
      const Tender = require('../models/Tender');
      const tender = await Tender.findById(bid.tender);
      const bidderName = bid.bidderName || 'A bidder';

      // Notify purchasing officers (new bid to review)
      await notifyPurchasingOfficers(
        'bid_submitted',
        'New Bid Submitted',
        `${bidderName} submitted a bid for "${tender?.title || 'a tender'}"`,
        bid._id.toString(),
        'bid'
      );

      // Notify the bidder (confirmation of submission)
      if (bid.bidderId) {
        await createNotification(
          bid.bidderId,
          'bid_submitted',
          'Bid Submitted Successfully ✓',
          `Your bid for "${tender?.title || 'tender'}" has been submitted and is under review.`,
          bid._id.toString(),
          'bid'
        );
      }
    } catch (err) {
      console.error('[BID API] Error creating notification:', err.message);
    }


    try {
      await AuditLog.create({
        action: 'bid.create',
        actorId: req.user?._id,
        actorRole: req.user?.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: payload,
        ip: req.ip
      });
    } catch (e) { /* non-blocking */ }

    // Populate tender for consistency with other endpoints
    // In Mongoose 6+, populate is chainable on the document if you await it, or use .populate() on creation if supported.
    // Safest way is to re-fetch or use populate on the doc.
    await bid.populate('tender', 'title');

    // Explicitly convert to object to ensure virtuals/populated fields are present
    const bidData = bid.toObject();

    res.status(201).json({ success: true, message: 'Bid placed', data: bidData });
  } catch (err) {
    console.error('[BID API] Full Error:', err); // Show full error
    console.error('[BID API] Error message:', err.message);
    console.error('[BID API] Error stack:', err.stack);
    res.status(400).json({ success: false, message: 'Error placing bid', error: err.message });
  }
});

// Update bid (Bidder can update their own bid before tender closes)
router.put('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const bid = await Bid.findById(id).populate('tender');

    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Only the bidder who created the bid can update it
    if (bid.bidderId && bid.bidderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only update your own bids' });
    }

    // Check if tender is still open
    const Tender = require('../models/Tender');
    const tender = await Tender.findById(bid.tender._id);
    if (tender && (tender.status === 'closed' || tender.status === 'awarded')) {
      return res.status(400).json({ success: false, message: 'Cannot update bid for a closed tender' });
    }

    // Update allowed fields
    const allowedUpdates = [
      'proposedAmount',
      'deliveryTime',
      'warranty',
      'paymentTerms',
      'proposalDocument',
      'documents'
    ];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        bid[field] = req.body[field];
      }
    });

    await bid.save();

    // Log the action
    try {
      await AuditLog.create({
        action: 'bid.update',
        actorId: req.user._id,
        actorRole: req.user.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: req.body,
        ip: req.ip
      });
    } catch (e) { /* non-blocking */ }

    res.json({ success: true, message: 'Bid updated successfully', data: bid });
  } catch (err) {
    console.error('[BID API] Error updating bid:', err.message);
    res.status(500).json({ success: false, message: 'Error updating bid', error: err.message });
  }
});

// Delete bid (Bidder can delete their own bid before tender closes)
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const bid = await Bid.findById(id).populate('tender');

    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Only the bidder who created the bid can delete it
    if (bid.bidderId && bid.bidderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own bids' });
    }

    // Check if tender is still open
    const Tender = require('../models/Tender');
    const tender = await Tender.findById(bid.tender._id);
    if (tender && (tender.status === 'closed' || tender.status === 'awarded')) {
      return res.status(400).json({ success: false, message: 'Cannot delete bid for a closed tender' });
    }

    await bid.deleteOne();

    // Log the action
    try {
      await AuditLog.create({
        action: 'bid.delete',
        actorId: req.user._id,
        actorRole: req.user.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: { deleted: true },
        ip: req.ip
      });
    } catch (e) { /* non-blocking */ }

    res.json({ success: true, message: 'Bid deleted successfully' });
  } catch (err) {
    console.error('[BID API] Error deleting bid:', err.message);
    res.status(500).json({ success: false, message: 'Error deleting bid', error: err.message });
  }
});

// Helper to check if a tender is closed
function isTenderClosed(tender) {
  if (!tender) return false;
  if (tender.status === 'closed' || tender.status === 'awarded') return true;
  const now = new Date();
  return now >= new Date(tender.closingDate);
}

// Evaluate Bid (Technical & Financial)
router.patch('/:bidId/evaluate', protect, authorize('technical_evaluator', 'finance_officer', 'tender_committee'), async (req, res) => {
  try {
    const { bidId } = req.params;
    const {
      technicalStatus,
      technicalScore,
      technicalComments,
      financialScore,
      complianceScore,
      budgetCompliance,
      taxCompliance,
      financialStrength,
      financialComments,
      financialDecision // 'approve' or 'reject'
    } = req.body;

    const bid = await Bid.findById(bidId).populate('tender'); // Ensure tender is populated for notifications
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Sealed Bid Principle: Evaluators cannot evaluate until tender is closed
    if (!isTenderClosed(bid.tender) && !['admin', 'purchasing_officer'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Evaluation is not allowed until the tender is officially closed.'
      });
    }

    // --- Technical Evaluation Logic ---
    if (req.user.role === 'technical_evaluator') {
      if (technicalStatus) {
        if (!['technical_pass', 'technical_fail'].includes(technicalStatus)) {
          return res.status(400).json({ success: false, message: 'Invalid technical status' });
        }
        bid.technicalStatus = technicalStatus;

        // If failed technically, reject the bid immediately
        if (technicalStatus === 'technical_fail') {
          bid.status = 'rejected';

          // Notify Bidder about Technical Failure
          if (bid.bidderId) {
            try {
              const { createNotification } = require('../utils/notificationHelper');
              await createNotification(
                bid.bidderId,
                'bid_technical_fail',
                'Technical Evaluation Update',
                `Your bid for "${bid.tender?.title || 'tender'}" did not meet the technical requirements and has been rejected. ${technicalComments ? `Comments: ${technicalComments}` : ''}`,
                bid._id.toString(),
                'bid'
              );
            } catch (notifyErr) {
              console.error('Notification error:', notifyErr);
            }
          }
        } else {
          // If passed, mark as evaluated (ready for next stage)
          bid.status = 'evaluated';

          // Notify Bidder about Technical Pass
          if (bid.bidderId) {
            try {
              const { createNotification } = require('../utils/notificationHelper');
              await createNotification(
                bid.bidderId,
                'bid_technical_pass',
                'Technical Evaluation Passed',
                `Congratulations! Your bid for "${bid.tender?.title || 'tender'}" has passed the technical evaluation and moved to financial review.`,
                bid._id.toString(),
                'bid'
              );
            } catch (notifyErr) {
              console.error('Notification error:', notifyErr);
            }
          }
        }
      }
      if (technicalScore !== undefined) bid.technicalScore = technicalScore;
      if (technicalComments !== undefined) bid.technicalComments = technicalComments;

      bid.evaluatedAt = new Date();
    }

    // --- Financial Evaluation Logic ---
    else if (req.user.role === 'finance_officer') {
      // Finance Officer can ONLY evaluate bids that passed technical evaluation
      if (bid.technicalStatus !== 'technical_pass') {
        return res.status(403).json({
          success: false,
          message: 'Cannot perform financial evaluation. Bid has not passed technical evaluation.'
        });
      }

      if (financialScore !== undefined) bid.financialScore = financialScore;
      if (complianceScore !== undefined) bid.complianceScore = complianceScore;
      if (budgetCompliance !== undefined) bid.budgetCompliance = budgetCompliance;
      if (taxCompliance !== undefined) bid.taxCompliance = taxCompliance;
      if (financialStrength !== undefined) bid.financialStrength = financialStrength;
      if (financialComments !== undefined) bid.financialComments = financialComments;

      // Handle Financial Decision
      if (financialDecision === 'approve') {
        bid.status = 'financially_approved';

        // Notify Tender Committee (Ready for Final Decision)
        try {
          const { notifyCommittee } = require('../utils/notificationHelper');
          await notifyCommittee(
            'bid_financially_approved',
            'Bid Ready for Final Review',
            `A bid for "${bid.tender?.title || 'tender'}" has passed financial evaluation and is ready for your final decision.`,
            bid._id.toString(),
            'bid'
          );
        } catch (err) { console.error('Notification error:', err); }

        // Notify Bidder
        if (bid.bidderId) {
          try {
            const { createNotification } = require('../utils/notificationHelper');
            await createNotification(
              bid.bidderId,
              'bid_financial_pass',
              'Financial Evaluation Passed',
              `Your bid for "${bid.tender?.title || 'tender'}" has passed financial evaluation and is now with the Tender Committee for final review.`,
              bid._id.toString(),
              'bid'
            );
          } catch (err) { console.error('Notification error:', err); }
        }

      } else if (financialDecision === 'reject') {
        bid.status = 'rejected';

        // Notify Bidder
        if (bid.bidderId) {
          try {
            const { createNotification } = require('../utils/notificationHelper');
            await createNotification(
              bid.bidderId,
              'bid_financial_fail',
              'Financial Evaluation Update',
              `Your bid for "${bid.tender?.title || 'tender'}" did not meet the financial requirements and has been rejected.`,
              bid._id.toString(),
              'bid'
            );
          } catch (err) { console.error('Notification error:', err); }
        }
      } else {
        // Default: Work in progress
        bid.status = 'under_financial_review';
      }
    }

    // --- Tender Committee Logic (Optional Override) ---
    else if (req.user.role === 'tender_committee') {
      // Committee can potentially edit both or add recommendations (handled in separate recommendation endpoint usually)
      // For this specific request, we focus on the separation of Tech vs Finance
    }

    // Calculate Total Score if both exist
    if (bid.technicalScore !== undefined && bid.financialScore !== undefined) {
      bid.totalScore = (bid.technicalScore || 0) + (bid.financialScore || 0);
    }

    await bid.save();

    // Log the evaluation
    try {
      await AuditLog.create({
        action: 'bid.evaluate',
        actorId: req.user._id,
        actorRole: req.user.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: req.body,
        ip: req.ip
      });
    } catch (e) { /* non-blocking */ }

    res.json({
      success: true,
      message: 'Bid evaluation updated successfully',
      data: bid
    });

  } catch (err) {
    console.error('[BID API] Error evaluating bid:', err.message);
    res.status(500).json({ success: false, message: 'Error evaluating bid', error: err.message });
  }
});

// Update bid status (Administrative / Legacy)
router.patch('/:bidId/status', protect, authorize('admin', 'purchasing_officer', 'tender_committee'), async (req, res) => {
  try {
    const { bidId } = req.params;
    const { status, notes } = req.body;

    console.log('[BID API] Updating bid status:', bidId, status);

    const allowedStatuses = ['submitted', 'under_review', 'under_financial_review', 'evaluated', 'rejected'];
    if (!allowedStatuses.includes(status)) {
      return res.status(403).json({
        success: false,
        message: `Invalid status update. Allowed statuses: ${allowedStatuses.join(', ')}`
      });
    }

    const bid = await Bid.findById(bidId);
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Update bid status
    bid.status = status;
    if (notes) {
      bid.technicalComments = notes; // Store administrative notes
    }
    await bid.save();

    // Log the action
    try {
      await AuditLog.create({
        action: 'bid.status_update',
        actorId: req.user?._id,
        actorRole: req.user?.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: { status, notes },
        ip: req.ip
      });

      // Notify Bidder
      if (bid.bidderId) {
        const { createNotification } = require('../utils/notificationHelper');
        await createNotification(
          bid.bidderId,
          'bid_status_update',
          'Bid Status Updated',
          `Your bid status has been updated to: ${status.replace('_', ' ')}. ${notes ? `Note: ${notes}` : ''}`,
          bid._id.toString(),
          'bid'
        );
      }
    } catch (e) { /* non-blocking */ }

    res.json({
      success: true,
      message: `Bid status updated to ${status}`,
      data: bid
    });
  } catch (err) {
    console.error('[BID API] Error updating bid status:', err.message);
    res.status(500).json({ success: false, message: 'Error updating bid status', error: err.message });
  }
});

// Award or Reject bid (Purchasing Officer ONLY)
router.patch('/:bidId/award', protect, authorize('admin', 'purchasing_officer'), async (req, res) => {
  try {
    const { bidId } = req.params;
    const { status, comments } = req.body; // status: 'awarded' or 'rejected'

    console.log('[BID API] Award/Reject bid:', bidId, status);

    // Validate status
    if (!['awarded', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be either "awarded" or "rejected"'
      });
    }

    const bid = await Bid.findById(bidId).populate('tender', 'title');
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Update bid status
    bid.status = status;
    if (comments) {
      bid.technicalComments = (bid.technicalComments || '') + '\n' + comments;
    }

    // If awarding, set pending acceptance and deadline
    if (status === 'awarded') {
      bid.awardStatus = 'pending_acceptance';
      bid.awardedAt = new Date();
      // Set deadline to 24 hours from now
      const deadline = new Date();
      deadline.setHours(deadline.getHours() + 24);
      bid.acceptanceDeadline = deadline;
    } else {
      // If rejecting manually
      bid.awardStatus = 'none';
    }

    await bid.save();

    // Automatically close the tender if it's still open
    // This ensures the tender status reflects that an award decision has been made
    if (status === 'awarded') {
      const Tender = require('../models/Tender');
      const tender = await Tender.findById(bid.tender._id);
      if (tender && (tender.status === 'open' || tender.status === 'published' || tender.status === 'upcoming')) {
        console.log(`[BID API] Automatically closing tender ${tender._id} due to provisional award`);
        tender.status = 'closed';
        await tender.save();
      }
    }

    // Notification Logic
    try {
      const { createNotification } = require('../utils/notificationHelper');

      // 1. Notify the specific bidder about their result
      if (bid.bidderId) {
        if (status === 'awarded') {
          await createNotification(
            bid.bidderId,
            'bid_awarded_pending',
            '🎉 Bid Provisionally Awarded - Action Required',
            `Congratulations! Your bid for "${bid.tender?.title || 'tender'}" has been selected. You have 24 hours to ACCEPT this award, otherwise it will be revoked. Deadline: ${bid.acceptanceDeadline.toLocaleString()}`,
            bid._id.toString(),
            'bid'
          );
        } else {
          await createNotification(
            bid.bidderId,
            'bid_rejected',
            '❌ Bid Not Selected',
            `Your bid for "${bid.tender?.title || 'tender'}" was not selected. ${comments || ''}`,
            bid._id.toString(),
            'bid'
          );
        }
      }

      // Note: We do NOT reject other bids yet. That happens when the bidder ACCEPTS.

    } catch (err) {
      console.error('Error creating notification:', err);
    }

    // Log the action
    try {
      await AuditLog.create({
        action: status === 'awarded' ? 'bid.award_provisional' : 'bid.reject',
        actorId: req.user?._id,
        actorRole: req.user?.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: { status, comments, awardStatus: bid.awardStatus },
        ip: req.ip
      });
    } catch (e) { /* non-blocking */ }

    res.json({
      success: true,
      message: status === 'awarded' ? 'Bid awarded provisionally. Waiting for bidder acceptance.' : 'Bid rejected successfully',
      data: bid
    });
  } catch (err) {
    console.error('[BID API] Error awarding/rejecting bid:', err.message);
    res.status(500).json({ success: false, message: 'Error processing bid decision', error: err.message });
  }
});

// Bidder Response to Award (Accept/Decline)
router.patch('/:bidId/respond-award', protect, authorize('bidder'), async (req, res) => {
  try {
    const { bidId } = req.params;
    const { response } = req.body; // 'accept' or 'decline'

    if (!['accept', 'decline'].includes(response)) {
      return res.status(400).json({ success: false, message: 'Invalid response. Must be "accept" or "decline".' });
    }

    const bid = await Bid.findById(bidId).populate('tender');
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Verify ownership
    if (bid.bidderId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to respond to this award' });
    }

    // Verify status
    if (bid.status !== 'awarded' || bid.awardStatus !== 'pending_acceptance') {
      return res.status(400).json({ success: false, message: 'This bid is not pending acceptance' });
    }

    // Verify deadline
    if (new Date() > new Date(bid.acceptanceDeadline)) {
      return res.status(400).json({ success: false, message: 'Award acceptance deadline has passed' });
    }

    if (response === 'accept') {
      bid.awardStatus = 'accepted';
      bid.respondedAt = new Date();
      await bid.save();

      // --- Finalize Award Logic (Moved from award endpoint) ---

      // Update Tender status to 'awarded'
      const Tender = require('../models/Tender');
      await Tender.findByIdAndUpdate(bid.tender._id, { status: 'awarded' });

      // Notify other stakeholders
      const { notifyRoles, createNotification } = require('../utils/notificationHelper');
      const tenderTitle = bid.tender?.title || 'Tender';
      const winnerName = bid.bidderName || 'A bidder';

      // Notify Committee, Finance, Purchasing Officers, and ALL Bidders
      await notifyRoles(
        ['tender_committee', 'finance_officer', 'purchasing_officer', 'bidder'],
        'tender_awarded_confirmed',
        '🏆 Tender Award Confirmed',
        `The bidder ${winnerName} has ACCEPTED the award for "${tenderTitle}". The tender process is now complete.`,
        bid.tender._id.toString(),
        'tender'
      );

      // Notify Bidder (Confirmation)
      await createNotification(
        bid.bidderId,
        'award_accepted',
        '✅ Award Accepted',
        `You have successfully accepted the award for "${tenderTitle}". Please proceed with contract signing.`,
        bid._id.toString(),
        'bid'
      );

      // Reject other bids and notify participants
      const otherBids = await Bid.find({
        tender: bid.tender._id,
        _id: { $ne: bid._id }
      });

      for (const otherBid of otherBids) {
        otherBid.status = 'rejected';
        otherBid.technicalComments = 'Another bidder was selected and accepted the award.';
        await otherBid.save();

        if (otherBid.bidderId) {
          await createNotification(
            otherBid.bidderId,
            'bid_rejected',
            '❌ Bid Not Selected',
            `The tender "${tenderTitle}" has been awarded to another bidder. Thank you for your participation.`,
            otherBid._id.toString(),
            'bid'
          );
        }
      }
      console.log(`[BID API] Automatically rejected ${otherBids.length} other bids after acceptance.`);

    } else {
      // Declined
      bid.awardStatus = 'declined';
      bid.status = 'rejected'; // Or keep as awarded but declined? Better to mark rejected so another can be picked.
      bid.respondedAt = new Date();
      await bid.save();

      // Notify Purchasing Officer
      const { notifyPurchasingOfficers } = require('../utils/notificationHelper');
      await notifyPurchasingOfficers(
        'award_declined',
        '⚠️ Award Declined',
        `The bidder ${bid.bidderName} has DECLINED the award for "${bid.tender?.title}". Please select the next best bidder.`,
        bid._id.toString(),
        'bid'
      );
    }

    // Log action
    try {
      const AuditLog = require('../models/AuditLog');
      await AuditLog.create({
        action: response === 'accept' ? 'bid.award_accept' : 'bid.award_decline',
        actorId: req.user._id,
        actorRole: req.user.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: { awardStatus: bid.awardStatus },
        ip: req.ip
      });
    } catch (e) { }

    res.json({
      success: true,
      message: response === 'accept' ? 'Award accepted successfully' : 'Award declined',
      data: bid
    });

  } catch (err) {
    console.error('[BID API] Error responding to award:', err.message);
    res.status(500).json({ success: false, message: 'Error processing response', error: err.message });
  }
});

// Physical Inspection (Technical Evaluator ONLY)
router.patch('/:bidId/physical-inspection', protect, authorize('technical_evaluator'), async (req, res) => {
  try {
    const { bidId } = req.params;
    const { physicalInspection } = req.body;

    const bid = await Bid.findById(bidId).populate('tender');
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Only allow for awarded bids
    if (bid.status !== 'awarded') {
      return res.status(400).json({ success: false, message: 'Physical inspection can only be performed on awarded bids' });
    }

    bid.physicalInspection = physicalInspection;
    await bid.save();

    // Log the action
    try {
      await AuditLog.create({
        action: 'bid.physical_inspection',
        actorId: req.user._id,
        actorRole: req.user.role,
        entityType: 'Bid',
        entityId: String(bid._id),
        changes: { physicalInspection },
        ip: req.ip
      });
    } catch (e) { /* non-blocking */ }

    // Notify Purchasing Officers and Admins
    try {
      const { notifyPurchasingOfficers, notifyAdmins } = require('../utils/notificationHelper');
      const statusText = physicalInspection.status === 'passed' ? 'PASSED' : 'FAILED (Errors Found)';
      const message = `Physical inspection for bid by ${bid.bidderName} on "${bid.tender?.title}" has been completed. Status: ${statusText}.`;

      await notifyPurchasingOfficers('physical_inspection_complete', 'Physical Inspection Complete', message, bid._id.toString(), 'bid');
      await notifyAdmins('physical_inspection_complete', 'Physical Inspection Complete', message, bid._id.toString(), 'bid');
    } catch (err) {
      console.error('Notification error:', err);
    }

    res.json({
      success: true,
      message: 'Physical inspection report saved successfully',
      data: bid
    });
  } catch (err) {
    console.error('[BID API] Error saving physical inspection:', err.message);
    res.status(500).json({ success: false, message: 'Error saving physical inspection', error: err.message });
  }
});

module.exports = router;