const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    userRole: { type: String, required: true }, // For easier querying
    type: {
        type: String,
        required: true,
        enum: [
            'bidder_registered', 'bid_submitted', 'tender_published', 'payment_submitted',
            'payment_approved', 'payment_rejected', 'payment_received', 'complaint_filed',
            'tender_deadline', 'bid_reviewed', 'user_approved', 'tender_closed',
            'tender_cancelled', 'tender_extended', 'financial_report_submitted',
            'technical_report_submitted', 'financial_review_updated', 'technical_review_updated',
            'technical_passed', 'bid_evaluated', 'bid_awarded_pending', 'bid_rejected',
            'bid_technical_fail', 'bid_technical_pass', 'bid_financially_approved',
            'bid_financial_pass', 'bid_financial_fail', 'bid_status_update',
            'tender_awarded_confirmed', 'award_accepted', 'award_declined', 'complaint_updated'
        ]
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    relatedId: { type: String }, // ID of related entity
    relatedType: { type: String, enum: ['tender', 'bid', 'user', 'payment', 'complaint'] },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Index for faster queries
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ userRole: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
