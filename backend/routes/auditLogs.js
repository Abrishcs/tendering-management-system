const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
const { protect, authorize } = require('../middleware/auth');

// @desc    Get all audit logs
// @route   GET /api/audit-logs
// @access  Private/Admin
router.get('/', protect, authorize('admin'), async (req, res) => {
    try {
        const logs = await AuditLog.find()
            .populate('actorId', 'username email profile.fullName')
            .sort({ createdAt: -1 })
            .limit(200);

        res.json({
            success: true,
            count: logs.length,
            data: logs
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching audit logs',
            error: error.message
        });
    }
});

module.exports = router;
