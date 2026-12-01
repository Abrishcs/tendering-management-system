const express = require('express');
const Bid = require('../models/Bid');
const AuditLog = require('../models/AuditLog');
const AIService = require('../services/AIService');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// Helper to check if a tender is closed
function isTenderClosed(tender) {
  if (!tender) return false;
  if (tender.status === 'closed' || tender.status === 'awarded') return true;
  const now = new Date();
  return now >= new Date(tender.closingDate);
}

// Update bid evaluation
router.patch('/:bidId', protect, authorize('tender_committee', 'finance_officer', 'technical_evaluator'), async (req, res) => {
  try {
    const { bidId } = req.params;
    const evaluationData = req.body;

    const bid = await Bid.findById(bidId).populate('tender');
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

    console.log('[EVALUATION API] Updating bid evaluation:', bidId, evaluationData);
    // ... rest of update logic (omitted for brevity in instruction, but I will include it in the actual replacement)
    const update = {
      evaluatedAt: new Date().toISOString()
    };

    if (typeof evaluationData.technicalScore === 'number') {
      update.technicalScore = evaluationData.technicalScore;
    }
    if (typeof evaluationData.financialScore === 'number') {
      update.financialScore = evaluationData.financialScore;
      if (typeof evaluationData.budgetCompliance === 'string') update.budgetCompliance = evaluationData.budgetCompliance;
      if (typeof evaluationData.taxCompliance === 'string') update.taxCompliance = evaluationData.taxCompliance;
      if (typeof evaluationData.financialStrength === 'string') update.financialStrength = evaluationData.financialStrength;
      if (typeof evaluationData.budgetScore === 'number' || !isNaN(evaluationData.budgetScore)) update.budgetScore = Number(evaluationData.budgetScore);
      if (typeof evaluationData.taxScore === 'number' || !isNaN(evaluationData.taxScore)) update.taxScore = Number(evaluationData.taxScore);
      if (typeof evaluationData.strengthScore === 'number' || !isNaN(evaluationData.strengthScore)) update.strengthScore = Number(evaluationData.strengthScore);
      if (evaluationData.verifiedDocs && typeof evaluationData.verifiedDocs === 'object') update.verifiedDocs = evaluationData.verifiedDocs;
    }
    if (typeof evaluationData.totalScore === 'number') update.totalScore = evaluationData.totalScore;
    if (typeof evaluationData.technicalComments === 'string') update.technicalComments = evaluationData.technicalComments;
    if (typeof evaluationData.financialComments === 'string') update.financialComments = evaluationData.financialComments;
    if (typeof evaluationData.comments === 'string') {
      if (typeof evaluationData.financialScore === 'number') update.financialComments = evaluationData.comments;
      else update.technicalComments = evaluationData.comments;
    }
    if (typeof evaluationData.status === 'string') update.status = evaluationData.status;
    if (typeof evaluationData.technicalStatus === 'string') update.technicalStatus = evaluationData.technicalStatus;
    if (Array.isArray(evaluationData.technicalEvaluationDetails)) update.technicalEvaluationDetails = evaluationData.technicalEvaluationDetails;
    if (typeof evaluationData.complianceScore === 'number') update.complianceScore = evaluationData.complianceScore;
    if (typeof evaluationData.qualityScore === 'number') update.qualityScore = evaluationData.qualityScore;
    if (typeof evaluationData.deliveryScore === 'number') update.deliveryScore = evaluationData.deliveryScore;
    if (typeof evaluationData.overallScore === 'number') update.totalScore = evaluationData.overallScore;
    else if (typeof evaluationData.totalScore === 'number') update.totalScore = evaluationData.totalScore;
    if (typeof evaluationData.recommendation === 'string') update.recommendation = evaluationData.recommendation;
    if (typeof evaluationData.strengths === 'string') update.strengths = evaluationData.strengths;
    if (typeof evaluationData.weaknesses === 'string') update.weaknesses = evaluationData.weaknesses;
    if (typeof evaluationData.risks === 'string') update.risks = evaluationData.risks;

    const updatedBid = await Bid.findByIdAndUpdate(bidId, update, { new: true }).populate('tender', 'title');

    // Notifications logic...
    try {
      const { notifyCommittee, notifyPurchasingOfficers, notifyFinanceOfficers } = require('../utils/notificationHelper');
      const actorRole = req.user?.role;
      const tenderTitle = updatedBid.tender?.title || 'a tender';
      const bidderName = updatedBid.bidderName || 'Bidder';

      if (actorRole === 'finance_officer') {
        await notifyCommittee('financial_review_updated', 'Financial Review Update', `Financial review updated for bid by ${bidderName} on "${tenderTitle}".`, updatedBid._id.toString(), 'bid');
      } else if (actorRole === 'technical_evaluator') {
        await notifyCommittee('technical_review_updated', 'Technical Review Update', `Technical review updated for bid by ${bidderName} on "${tenderTitle}".`, updatedBid._id.toString(), 'bid');
        if (update.technicalStatus === 'technical_pass') {
          await notifyFinanceOfficers('technical_passed', 'Technical Evaluation Passed', `Bid by ${bidderName} for "${tenderTitle}" has passed technical evaluation and is ready for financial review.`, updatedBid._id.toString(), 'bid');
        }
      }
      if (update.status === 'evaluated') {
        await notifyPurchasingOfficers('bid_evaluated', 'Bid Evaluated', `Bid by ${bidderName} for "${tenderTitle}" has been fully evaluated.`, updatedBid._id.toString(), 'bid');
      }
    } catch (notifErr) { console.error('Notification error:', notifErr); }

    try { await AuditLog.create({ action: 'evaluation.update', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Bid', entityId: String(updatedBid._id), changes: evaluationData, ip: req.ip }); } catch (e) { }
    // AI Anti-Corruption Audit
    try {
      const aiResult = await AIService.analyzeBid(updatedBid, evaluationData);

      // Update the Evaluation document (or Bid document if that's where we store it, 
      // but the plan said Evaluation model. Wait, the route updates the BID directly.
      // The schema change was in Evaluation.js, but this route updates 'Bid'.
      // Let's check if there is an Evaluation document linked or if Bid has the fields.
      // The Bid model has 'technicalScore' etc directly. 
      // The Evaluation model seems to be a separate record.
      // Let's look at the route again. It updates 'Bid'.
      // "router.patch('/:bidId'..." -> "Bid.findByIdAndUpdate(bidId..."
      // So I should probably store the AI result in the BID model if that's what is being used,
      // OR find the associated Evaluation document.
      // However, the user's code seems to be mixing them or migrating.
      // The current route updates the BID. 
      // I modified Evaluation.js, but maybe I should have modified Bid.js?
      // Let's check Bid.js again.
      // Bid.js has 'technicalScore', 'financialScore'.
      // Evaluation.js has 'technicalScore', 'financialScore'.
      // The route uses Bid.findByIdAndUpdate.
      // So I should add 'aiAnalysis' to Bid.js as well, or instead.
      // Given the route updates Bid, I MUST update Bid.js to store the result there 
      // OR create/update an Evaluation document here.
      // For simplicity and to match the existing flow which updates Bid directly, 
      // I will add aiAnalysis to Bid.js and update it there.

      // RE-PLANNING MICRO-STEP: Update Bid.js as well.

      updatedBid.aiAnalysis = aiResult;
      await updatedBid.save();

    } catch (aiError) {
      console.error('AI Service Error:', aiError);
    }

    res.json({ success: true, message: 'Bid evaluation updated successfully', data: updatedBid });
  } catch (error) {
    console.error('[EVALUATION API] Error updating evaluation:', error);
    res.status(500).json({ success: false, message: 'Error updating evaluation', error: error.message });
  }
});

// Get bid evaluation details
router.get('/:bidId', protect, async (req, res) => {
  try {
    const { bidId } = req.params;
    const bid = await Bid.findById(bidId).populate('tender', 'title description budget status closingDate');

    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    // Sealed Bid Principle: Evaluators cannot see bid details until tender is closed
    const isEvaluator = ['technical_evaluator', 'finance_officer', 'tender_committee'].includes(req.user.role);
    if (isEvaluator && !isTenderClosed(bid.tender)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: Bid details are sealed until the tender is closed.'
      });
    }

    res.json({ success: true, data: bid });
  } catch (error) {
    console.error('[EVALUATION API] Error fetching bid:', error);
    res.status(500).json({ success: false, message: 'Error fetching bid', error: error.message });
  }
});

// Submit Consolidated Financial Report
router.post('/financial-report/:tenderId', protect, authorize('finance_officer'), async (req, res) => {
  try {
    const { tenderId } = req.params;
    const Tender = require('../models/Tender');

    // 1. Fetch all bids for this tender
    const bids = await Bid.find({ tender: tenderId });
    const tender = await Tender.findById(tenderId);

    if (!tender) {
      return res.status(404).json({ success: false, message: 'Tender not found' });
    }

    // 2. Calculate Statistics
    const totalBids = bids.length;
    const validBids = bids.filter(b => b.proposedAmount > 0);
    const totalAmount = validBids.reduce((sum, b) => sum + b.proposedAmount, 0);
    const averageBidAmount = validBids.length > 0 ? totalAmount / validBids.length : 0;
    const lowestBid = validBids.length > 0 ? Math.min(...validBids.map(b => b.proposedAmount)) : 0;

    // Budget Variance (Average vs Budget)
    const budgetVariance = tender.budget > 0 ? averageBidAmount - tender.budget : 0;
    const budgetVariancePercent = tender.budget > 0 ? (budgetVariance / tender.budget) * 100 : 0;

    // 3. Construct Report Data
    const financialReport = {
      summary: {
        totalBids,
        averageBidAmount,
        lowestBid,
        budgetVariance,
        budgetVariancePercent
      },
      bidsAnalysis: bids.map(b => ({
        bidderName: b.bidderName,
        bidAmount: b.proposedAmount,
        financialScore: b.financialScore,
        status: b.status,
        compliance: {
          budget: b.budgetCompliance,
          tax: b.taxCompliance,
          strength: b.financialStrength,
          budgetScore: b.budgetScore,
          taxScore: b.taxScore,
          strengthScore: b.strengthScore
        },
        comments: b.financialComments
      })),
      submittedAt: new Date(),
      submittedBy: req.user.profile?.fullName || req.user.username || 'Finance Officer',
      status: 'submitted'
    };

    // 4. Update Tender
    tender.financialReport = financialReport;
    await tender.save();

    // 5. Notify Tender Committee
    try {
      const { notifyCommittee } = require('../utils/notificationHelper');
      await notifyCommittee(
        'financial_report_submitted',
        'Financial Report Submitted',
        `Consolidated financial report for "${tender.title}" has been submitted for your review.`,
        tender._id.toString(),
        'tender'
      );
    } catch (err) {
      console.error('Notification error:', err);
    }

    // Log action
    try { await AuditLog.create({ action: 'report.financial_submit', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Tender', entityId: String(tender._id), changes: { financialReport }, ip: req.ip }); } catch (e) { }

    res.json({
      success: true,
      message: 'Financial report submitted successfully',
      data: financialReport
    });

  } catch (error) {
    console.error('[EVALUATION API] Error submitting financial report:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting financial report',
      error: error.message
    });
  }
});

// Get AI Insights for a bid (Real-time analysis without saving)
router.post('/insights/:bidId', protect, authorize('technical_evaluator', 'finance_officer', 'tender_committee'), async (req, res) => {
  try {
    const { bidId } = req.params;
    const evaluationData = req.body;

    const bid = await Bid.findById(bidId).populate('tender');
    if (!bid) {
      return res.status(404).json({ success: false, message: 'Bid not found' });
    }

    console.log('[EVALUATION API] Requesting AI Insights for bid:', bidId);

    // Use the AI Service to analyze the bid
    const aiResult = await AIService.analyzeBid(bid, evaluationData);

    res.json({
      success: true,
      message: 'AI Insights generated successfully',
      data: aiResult
    });
  } catch (error) {
    console.error('[EVALUATION API] Error generating AI insights:', error);
    res.status(500).json({ success: false, message: 'Error generating AI insights', error: error.message });
  }
});

module.exports = router;


