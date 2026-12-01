const express = require('express');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

// Get complaints
router.get('/', protect, authorize('admin', 'bidder', 'purchasing_officer'), async (req, res) => {
  try {
    let query = {};

    // If user is a bidder, only show their complaints
    if (req.user.role === 'bidder') {
      query = {
        $or: [
          { bidderId: req.user._id },
          { bidderEmail: req.user.email }
        ]
      };
    }
    // Purchasing Officers and Admins see ALL complaints (empty query)

    const complaints = await Complaint.find(query).sort({ submittedAt: -1 });
    res.json({ success: true, data: complaints });
  } catch (error) {
    console.error('[COMPLAINT API] Error fetching complaints:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching complaints',
      error: error.message
    });
  }
});

// Submit new complaint
router.post('/', protect, authorize('bidder'), async (req, res) => {
  try {
    const complaintData = req.body;
    console.log('[COMPLAINT API] Creating complaint:', complaintData);

    const complaint = new Complaint(complaintData);
    await complaint.save();

    // Notify Purchasing Officers
    try {
      const { notifyPurchasingOfficers } = require('../utils/notificationHelper');
      await notifyPurchasingOfficers(
        'complaint_filed',
        'New Complaint Filed',
        `A new complaint has been filed regarding "${complaint.subject || 'General Issue'}"`,
        complaint._id.toString(),
        'complaint'
      );
    } catch (err) {
      console.error('Error creating notification:', err);
    }

    try { await AuditLog.create({ action: 'complaint.create', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Complaint', entityId: String(complaint._id), changes: complaintData, ip: req.ip }); } catch (e) { }
    res.json({
      success: true,
      message: 'Complaint submitted successfully',
      data: complaint
    });
  } catch (error) {
    console.error('[COMPLAINT API] Error creating complaint:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting complaint',
      error: error.message
    });
  }
});

// Update complaint (Purchasing Officer response)
router.patch('/:complaintId', protect, authorize('admin', 'purchasing_officer'), async (req, res) => {
  try {
    const { complaintId } = req.params;
    const { adminResponse, status } = req.body; // Keeping 'adminResponse' field name for DB compatibility, but it's now handled by Finance/Admin

    console.log('[COMPLAINT API] Updating complaint:', complaintId, { adminResponse, status });

    const updatedComplaint = await Complaint.findByIdAndUpdate(
      complaintId,
      {
        adminResponse,
        status: status || 'under_review',
        respondedAt: new Date()
      },
      { new: true }
    );

    if (!updatedComplaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found'
      });
    }

    // Notify Bidder
    if (updatedComplaint.bidderId) {
      try {
        const { createNotification } = require('../utils/notificationHelper');
        await createNotification(
          updatedComplaint.bidderId,
          'complaint_updated',
          'Complaint Update',
          `Your complaint status has been updated to: ${status}. ${adminResponse ? 'A response has been provided.' : ''}`,
          updatedComplaint._id.toString(),
          'complaint'
        );
      } catch (err) {
        console.error('Error creating notification:', err);
      }
    }

    try { await AuditLog.create({ action: 'complaint.update', actorId: req.user?._id, actorRole: req.user?.role, entityType: 'Complaint', entityId: String(updatedComplaint._id), changes: { adminResponse, status }, ip: req.ip }); } catch (e) { }
    res.json({
      success: true,
      message: 'Complaint updated successfully',
      data: updatedComplaint
    });
  } catch (error) {
    console.error('[COMPLAINT API] Error updating complaint:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating complaint',
      error: error.message
    });
  }
});

module.exports = router;
