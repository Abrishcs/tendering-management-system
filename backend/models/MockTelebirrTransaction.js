const mongoose = require('mongoose');

const MockTelebirrTransactionSchema = new mongoose.Schema({
    transactionId: {
        type: String,
        required: true,
        unique: true
    },
    senderPhone: {
        type: String,
        required: true
    },
    receiverShortCode: {
        type: String,
        default: 'WSU-TENDERS'
    },
    amount: {
        type: Number,
        required: true
    },
    purpose: {
        type: String,
        required: true
    },
    tenderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tender'
    },
    bidderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    },
    status: {
        type: String,
        enum: ['completed', 'failed'],
        default: 'completed'
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('MockTelebirrTransaction', MockTelebirrTransactionSchema);
