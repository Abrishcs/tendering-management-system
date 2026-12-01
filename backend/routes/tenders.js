const express = require('express');
const Tender = require('../models/Tender');
const Document = require('../models/Document');
const Payment = require('../models/Payment');
const AuditLog = require('../models/AuditLog');
const { optionalAuth, protect, authorize } = require('../middleware/auth');
const router = express.Router();

// Get all tenders
router.get('/', async (req, res) => {
  try {
    const tenders = await Tender.find().sort({ createdAt: -1 });
    const now = new Date();
    const data = tenders.map(t => {
      const opening = new Date(t.openingDate);
      const closing = new Date(t.closingDate);

      // If tender is manually closed or cancelled, respect that status
      if (t.status === 'closed' || t.status === 'cancelled') {
        const json = t.toObject();
        json.status = t.status; // Keep the manual status
        return json;
      }

      // For other statuses, compute based on dates
      let computedStatus = 'published';
      if (now < opening) computedStatus = 'upcoming';
      else if (now >= opening && now < closing) computedStatus = 'open';
      else if (now >= closing) computedStatus = 'closed';

      const json = t.toObject();
      json.status = computedStatus;
      return json;
    });
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Get single tender by ID
router.get('/:id', async (req, res) => {
  try {
    const tender = await Tender.findById(req.params.id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    const json = tender.toObject();

    // If tender is manually closed or cancelled, respect that status
    if (tender.status === 'closed' || tender.status === 'cancelled') {
      json.status = tender.status; // Keep the manual status
      return res.json({ success: true, data: json });
    }

    // For other statuses, compute based on dates
    const now = new Date();
    const opening = new Date(tender.openingDate);
    const closing = new Date(tender.closingDate);
    let computedStatus = 'published';
    if (now < opening) computedStatus = 'upcoming';
    else if (now >= opening && now < closing) computedStatus = 'open';
    else if (now >= closing) computedStatus = 'closed';

    json.status = computedStatus;

    res.json({ success: true, data: json });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

// Create a new tender
router.post('/', async (req, res) => {
  try {
    // All fields direct from frontend
    const documents = req.body.documents || [];
    // Date validation
    const opening = new Date(req.body.openingDate);
    const closing = new Date(req.body.closingDate);
    const now = new Date();
    // Allow 5 minute grace period for 'now'
    const gracePeriod = new Date(now.getTime() - 5 * 60 * 1000);

    if (opening < gracePeriod) {
      return res.status(400).json({ success: false, message: 'Opening date cannot be in the past' });
    }

    if (closing <= opening) {
      return res.status(400).json({ success: false, message: 'Closing date must be after opening date' });
    }

    const tenderPayload = { ...req.body };
    // Remove documents from payload stored separately on Document collection and inside Tender.documents
    delete tenderPayload.documents;

    const tender = await Tender.create({
      ...tenderPayload, documents: documents.map(d => ({
        name: d.name,
        type: d.type,
        size: d.size,
        url: d.url,
        uploadDate: d.uploadDate,
        uploadedBy: d.uploadedBy
      }))
    });

    // Audit Log
    try {
      await AuditLog.create({
        action: 'tender.create',
        actorId: req.user ? req.user.id : null,
        actorRole: req.user ? req.user.role : 'system',
        entityType: 'Tender',
        entityId: tender._id,
        metadata: { title: tender.title }
      });
    } catch (e) { console.error('Audit Log Error:', e); }

    // Attach any pre-uploaded Document records (by documentId, url, or name)
    console.log(`[TENDER CREATE] Associating ${documents.length} documents with tender ${tender._id}`);
    for (const d of documents) {
      try {
        let updated = null;

        // Try by documentId first (most reliable)
        if (d.documentId) {
          console.log(`[TENDER CREATE] Associating by documentId: ${d.documentId}`);
          updated = await Document.findByIdAndUpdate(d.documentId, { tenderId: tender._id });
        }

        // If documentId didn't work, try by URL
        if (!updated && d.url) {
          console.log(`[TENDER CREATE] Associating by URL: ${d.url}`);
          updated = await Document.findOneAndUpdate({ url: d.url }, { tenderId: tender._id });
        }

        // As a last resort, try by name and recent upload
        if (!updated && d.name) {
          const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
          console.log(`[TENDER CREATE] Associating by name: ${d.name}`);
          updated = await Document.findOneAndUpdate(
            {
              name: d.name,
              tenderId: null,
              createdAt: { $gte: fiveMinutesAgo }
            },
            { tenderId: tender._id }
          );
        }

        if (updated) {
          console.log(`[TENDER CREATE] ✓ Associated document: ${d.name}`);
        } else {
          console.warn(`[TENDER CREATE] ✗ Could not associate document: ${d.name}`);
        }
      } catch (innerErr) {
        console.error(`[TENDER CREATE] Error associating document ${d.name}:`, innerErr.message || innerErr);
      }
    }

    // Notify all approved bidders about new tender
    try {
      const { notifyBidders } = require('../utils/notificationHelper');
      await notifyBidders(
        'tender_published',
        'New Tender Published',
        `New tender available: "${tender.title}" in ${tender.category}`,
        tender._id.toString(),
        'tender'
      );
    } catch (err) {
      console.error('Error creating notification:', err);
    }

    res.status(201).json({ success: true, message: 'Tender created', data: tender });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Error creating tender', error: err.message });
  }
});

// Close a tender (explicit endpoint)
router.post('/:id/close', async (req, res) => {
  try {
    const tender = await Tender.findById(req.params.id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    tender.status = 'closed';
    await tender.save();

    // Notify Tender Committee and Technical Evaluators that tender is closed and ready for evaluation
    try {
      const { notifyCommittee, notifyTechnicalEvaluators, notifyBidders } = require('../utils/notificationHelper');
      await notifyCommittee(
        'tender_closed',
        'Tender Closed & Ready',
        `Tender "${tender.title}" is now closed. You can begin reviewing documents and bids.`,
        tender._id.toString(),
        'tender'
      );
      await notifyTechnicalEvaluators(
        'tender_closed',
        'Tender Technical Evaluation Required',
        `Tender "${tender.title}" is now closed. Please begin the technical evaluation of submitted bids.`,
        tender._id.toString(),
        'tender'
      );
      await notifyBidders(
        'tender_closed',
        'Tender Closed',
        `The tender "${tender.title}" has been closed.`,
        tender._id.toString(),
        'tender'
      );
    } catch (err) {
      console.error('Notification error:', err);
    }

    res.json({ success: true, message: 'Tender closed successfully', data: tender });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error closing tender', error: err.message });
  }
});

// Open a tender (explicit endpoint)
router.post('/:id/open', async (req, res) => {
  try {
    const tender = await Tender.findById(req.params.id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    tender.status = 'open';
    await tender.save();

    res.json({ success: true, message: 'Tender opened successfully', data: tender });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error opening tender', error: err.message });
  }
});

// Cancel a tender
router.post('/:id/cancel', async (req, res) => {
  try {
    const tender = await Tender.findById(req.params.id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    tender.status = 'cancelled';
    await tender.save();

    // Notify Bidders and Committee
    try {
      const { notifyBidders, notifyCommittee } = require('../utils/notificationHelper');
      await notifyBidders(
        'tender_cancelled',
        'Tender Cancelled',
        `The tender "${tender.title}" has been cancelled.`,
        tender._id.toString(),
        'tender'
      );
      await notifyCommittee(
        'tender_cancelled',
        'Tender Cancelled',
        `The tender "${tender.title}" has been cancelled.`,
        tender._id.toString(),
        'tender'
      );
    } catch (err) {
      console.error('Notification error:', err);
    }

    res.json({ success: true, message: 'Tender cancelled successfully', data: tender });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error cancelling tender', error: err.message });
  }
});

// Extend tender closing date
router.post('/:id/extend', async (req, res) => {
  try {
    const { newClosingDate } = req.body;

    if (!newClosingDate) {
      return res.status(400).json({ success: false, message: 'newClosingDate is required' });
    }

    const tender = await Tender.findById(req.params.id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Validate that new date is in the future
    const newDate = new Date(newClosingDate);
    if (newDate <= new Date()) {
      return res.status(400).json({ success: false, message: 'New closing date must be in the future' });
    }

    tender.closingDate = newDate;
    await tender.save();

    // Notify Bidders
    try {
      const { notifyBidders } = require('../utils/notificationHelper');
      await notifyBidders(
        'tender_extended',
        'Tender Deadline Extended',
        `The deadline for "${tender.title}" has been extended to ${newDate.toLocaleDateString()}.`,
        tender._id.toString(),
        'tender'
      );
    } catch (err) {
      console.error('Notification error:', err);
    }

    res.json({ success: true, message: 'Tender deadline extended successfully', data: tender });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error extending tender', error: err.message });
  }
});

// Update tender status (generic endpoint)
router.patch('/:id/status', async (req, res) => {
  try {
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, message: 'status is required' });
    }

    const validStatuses = ['draft', 'published', 'open', 'closed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const tender = await Tender.findById(req.params.id);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    tender.status = status;
    await tender.save();

    res.json({ success: true, message: `Tender status updated to ${status}`, data: tender });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error updating tender status', error: err.message });
  }
});





// Helper to check if a tender is closed
function isTenderClosed(tender) {
  if (!tender) return false;
  // Tender is closed if: manually closed/awarded OR deadline passed
  if (tender.status === 'closed' || tender.status === 'awarded') return true;
  const now = new Date();
  return now >= new Date(tender.closingDate);
}

// List tender documents with confidentiality: hidden until tender closes
router.get('/:tenderId/documents', optionalAuth, async (req, res) => {
  try {
    const { tenderId } = req.params;
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    const tenderClosed = isTenderClosed(tender);
    const userRole = req.user?.role;

    // Roles that can bypass payment locks on university documents
    const canBypassPayment = ['admin', 'purchasing_officer', 'finance_officer', 'tender_committee', 'technical_evaluator'].includes(userRole);

    // Roles that can see bidder documents (Sealed Bid Protection)
    // IMPORTANT: Technical evaluators can ONLY see bidder docs AFTER tender closes
    // Finance Officer & Committee also wait until close for fairness
    const canSeeSealedBids = ['admin', 'purchasing_officer'].includes(userRole);
    const canSeeAfterClose = ['technical_evaluator', 'finance_officer', 'tender_committee'].includes(userRole);

    let bidderHasAccess = false;
    if (req.user && req.user.role === 'bidder') {
      const bidderId = req.user._id ? req.user._id.toString() : null;
      if (bidderId) {
        const payment = await Payment.findOne({
          bidderId,
          tenderId,
          purpose: 'document_download_fee',
          status: 'approved' // ONLY approved payments - finance officer must approve first
        });
        bidderHasAccess = Boolean(payment);
      }
    }

    const query = { tenderId };

    // Logic for hiding sealed bids (bidder documents)
    // Sealed bids are hidden until tender closes (to prevent bias)
    if (!tenderClosed && !canSeeSealedBids) {
      if (userRole === 'bidder' && req.user._id) {
        // Bidder sees: (University Docs) OR (Their Own Docs)
        query.$or = [{ bidderId: null }, { bidderId: req.user._id }];
      } else {
        // Others (Finance/Committee/Technical) see ONLY University Docs UNTIL CLOSE
        query.bidderId = null;
      }
    } else if (tenderClosed && ['finance_officer', 'tender_committee'].includes(userRole)) {
      // SPECIAL RULE: Finance and Committee can ONLY see bidder docs AFTER technical evaluation is submitted
      if (tender.technicalReport?.status !== 'submitted') {
        console.log(`[DOCS API] Restricting bidder docs for ${userRole} - Technical evaluation not yet submitted`);
        query.bidderId = null;
      }
    }
    // After close: Technical evaluators can see ALL documents. 
    // Finance/Committee can see ALL only after technical report is submitted.

    console.log(`[DOCS API] TenderID: ${tenderId}, User: ${userRole || 'anonymous'}, Query:`, JSON.stringify(query));
    const docs = await Document.find(query).sort({ uploadedAt: -1 });
    console.log(`[DOCS API] Found ${docs.length} documents`);
    const sanitizedDocs = docs.map(doc => {
      const raw = doc.toObject();
      const officerDocument = !raw.bidderId;
      const requiresFee = officerDocument || raw.isLocked;
      const shouldLock = Boolean(
        requiresFee &&
        !bidderHasAccess &&
        !canBypassPayment &&
        !tenderClosed
      );

      console.log(`[DOCS SECURITY] Doc: ${raw.name}, Lock: ${shouldLock}, Reason: requiresFee=${requiresFee}, bidderAccess=${bidderHasAccess}, bypass=${canBypassPayment}, closed=${tenderClosed}`);

      return {
        ...raw,
        locked: shouldLock,
        lockMessage: shouldLock ? `Payment of ETB ${raw.accessFee || 50} required to unlock via Chapa or Telebirr.` : null,
        url: shouldLock ? null : raw.url  // CRITICAL: Remove URL if locked
      };
    });

    const requiresPayment = !tenderClosed && !canBypassPayment && sanitizedDocs.some(doc => doc.locked);

    return res.json({
      success: true,
      data: sanitizedDocs,
      meta: {
        tenderStatus: tenderClosed ? 'closed' : 'open',
        requiresPayment,
        hasPaid: bidderHasAccess || canBypassPayment || tenderClosed
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error fetching documents', error: err.message });
  }
});

// Upload a tender document (by bidder) - only allowed before closing
router.post('/:tenderId/documents', async (req, res) => {
  try {
    const { tenderId } = req.params;
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    if (isTenderClosed(tender)) {
      return res.status(400).json({ success: false, message: 'Tender is closed. Uploads are not allowed.' });
    }

    const { name, type, size, url, description, uploadedBy, bidderId } = req.body || {};
    if (!name || !type || !size || !url || !uploadedBy) {
      return res.status(400).json({ success: false, message: 'name, type, size, url and uploadedBy are required' });
    }

    const doc = await Document.create({
      tenderId,
      name,
      type,
      size,
      url,
      description: description || '',
      uploadedBy,
      bidderId: bidderId || null,
      isLocked: false,
      accessFee: 0
    });

    return res.status(201).json({ success: true, message: 'Document uploaded', data: doc });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Error uploading document', error: err.message });
  }
});

// Submit Financial Report (Finance Officer)
router.post('/:id/financial-report', async (req, res) => {
  try {
    const { summary, bidsAnalysis, submittedBy } = req.body;
    const tender = await Tender.findById(req.params.id);

    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Security Check: Financial Report can only be submitted AFTER tender is closed
    if (tender.status !== 'closed') {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Financial reports can only be submitted after the tender is closed.'
      });
    }

    tender.financialReport = {
      summary,
      bidsAnalysis,
      submittedAt: new Date(),
      submittedBy: submittedBy || 'Finance Officer',
      status: 'submitted'
    };

    await tender.save();

    // Notify Tender Committee
    try {
      const { notifyCommittee } = require('../utils/notificationHelper');
      await notifyCommittee(
        'financial_report_submitted',
        'Financial Report Received',
        `Financial report for "${tender.title}" has been submitted by Finance.`,
        tender._id.toString(),
        'tender'
      );
    } catch (err) {
      console.error('Notification error:', err);
    }

    res.json({ success: true, message: 'Financial report submitted successfully', data: tender });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error submitting report', error: err.message });
  }
});

// Submit Technical Report (Technical Evaluator)
router.post('/:id/technical-report', async (req, res) => {
  try {
    const { summary, bidsAnalysis, submittedBy } = req.body;
    const tender = await Tender.findById(req.params.id);

    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    tender.technicalReport = {
      summary,
      bidsAnalysis,
      submittedAt: new Date(),
      submittedBy: submittedBy || 'Technical Evaluator',
      status: 'submitted'
    };

    await tender.save();

    // Notify Tender Committee and Finance Officers
    try {
      const { notifyCommittee, notifyFinanceOfficers } = require('../utils/notificationHelper');
      await notifyCommittee(
        'technical_report_submitted',
        'Technical Report Received',
        `Technical evaluation report for "${tender.title}" has been submitted by Technical Team.`,
        tender._id.toString(),
        'tender'
      );
      await notifyFinanceOfficers(
        'technical_report_submitted',
        'Technical Evaluation Complete - Action Required',
        `Technical evaluation for "${tender.title}" is complete. You can now begin the financial review of qualified bids.`,
        tender._id.toString(),
        'tender'
      );
    } catch (err) {
      console.error('Notification error:', err);
    }

    res.json({ success: true, message: 'Technical report submitted successfully', data: tender });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error submitting report', error: err.message });
  }
});

// Update a tender (Purchasing Officer)
router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`[TENDER UPDATE] Updating tender ${id}`);
    console.log(`[TENDER UPDATE] Payload:`, JSON.stringify(req.body, null, 2));

    const existingTender = await Tender.findById(id);
    if (!existingTender) {
      console.log(`[TENDER UPDATE] Tender ${id} not found`);
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // Date validation for updates
    const newOpening = req.body.openingDate ? new Date(req.body.openingDate) : null;
    const newClosing = req.body.closingDate ? new Date(req.body.closingDate) : null;
    const currentOpening = new Date(existingTender.openingDate);
    const currentClosing = new Date(existingTender.closingDate);
    const now = new Date();
    // Allow 5 minute grace period for 'now'
    const gracePeriod = new Date(now.getTime() - 5 * 60 * 1000);

    // Helper to compare dates at minute level
    const isSameMinute = (d1, d2) => {
      return Math.floor(d1.getTime() / 60000) === Math.floor(d2.getTime() / 60000);
    };

    // 1. If opening date is being changed, it cannot be in the past (beyond grace period)
    if (newOpening && !isSameMinute(newOpening, currentOpening) && newOpening < gracePeriod) {
      return res.status(400).json({ success: false, message: 'New opening date cannot be in the past' });
    }

    // 2. The effective closing date must be after the effective opening date
    const effectiveOpening = newOpening || currentOpening;
    const effectiveClosing = newClosing || currentClosing;

    if (effectiveClosing <= effectiveOpening) {
      return res.status(400).json({ success: false, message: 'Closing date must be after opening date' });
    }

    const updateData = { ...req.body };

    // If documents are provided, we handle them specially
    if (updateData.documents) {
      updateData.documents = updateData.documents.map(d => ({
        name: d.name,
        type: d.type,
        size: d.size,
        url: d.url,
        uploadDate: d.uploadDate || new Date().toISOString(),
        uploadedBy: d.uploadedBy || 'Purchasing Officer'
      }));
    }

    // If the tender was manually closed but the officer is now updating dates,
    // we reset the status to 'published' so the dynamic status calculation
    // can take over (making it 'open' or 'upcoming' based on the new dates).


    if (existingTender.status === 'closed' && (updateData.openingDate || updateData.closingDate)) {
      console.log(`[TENDER UPDATE] Resetting status from closed to published for tender ${id}`);
      updateData.status = 'published';
    }

    // Use findByIdAndUpdate without runValidators to avoid issues with legacy data
    const tender = await Tender.findByIdAndUpdate(id, updateData, { new: true });

    // If documents were updated, also ensure Document collection is updated/associated
    if (req.body.documents) {
      for (const d of req.body.documents) {
        if (d.documentId) {
          try {
            await Document.findByIdAndUpdate(d.documentId, { tenderId: tender._id });
          } catch (docErr) {
            console.error(`[TENDER UPDATE] Error updating document ${d.documentId}:`, docErr.message);
            // Continue even if document update fails
          }
        }
      }
    }

    console.log(`[TENDER UPDATE] Tender ${id} updated successfully`);
    res.json({ success: true, message: 'Tender updated successfully', data: tender });
  } catch (err) {
    console.error(`[TENDER UPDATE] CRITICAL ERROR for tender ${req.params.id}:`, err);
    res.status(500).json({
      success: false,
      message: `Backend Error: ${err.message || 'Internal Server Error'}`,
      error: err.toString()
    });
  }
});

module.exports = router;