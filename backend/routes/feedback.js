const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const Feedback = require('../models/Feedback');

// @desc    Submit feedback
// @route   POST /api/feedback
// @access  Private (Bidder)
router.post('/', protect, authorize('bidder'), async (req, res) => {
    try {
        console.log('Feedback submission request:', req.body);
        console.log('User submitting feedback:', req.user);

        const { rating, comment } = req.body;

        if (!rating) {
            return res.status(400).json({ success: false, message: 'Rating is required' });
        }

        const feedback = await Feedback.create({
            user: req.user._id || req.user.id,
            rating,
            comment
        });

        console.log('Feedback created:', feedback);

        res.status(201).json({
            success: true,
            data: feedback,
            message: 'Feedback submitted successfully'
        });
    } catch (error) {
        console.error('Error submitting feedback:', error);
        res.status(500).json({ success: false, message: 'Server Error: ' + error.message });
    }
});

// @desc    Get all feedback
// @route   GET /api/feedback
// @access  Private (Admin, Purchasing Officer)
router.get('/', protect, authorize('admin', 'purchasing_officer'), async (req, res) => {
    try {
        const feedbacks = await Feedback.find()
            .populate('user', 'username email profile.fullName')
            .sort({ createdAt: -1 });

        res.json({ success: true, data: feedbacks });
    } catch (error) {
        console.error('Error fetching feedback:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

module.exports = router;
