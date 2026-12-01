// Server restarted to apply Telebirr fix
const express = require('express');
const router = express.Router();
const MockTelebirrTransaction = require('../models/MockTelebirrTransaction');
const Payment = require('../models/Payment');
const { protect, authorize } = require('../middleware/auth');

// Simulate a payment (Bidder Action)
router.post('/pay', protect, authorize('bidder'), async (req, res) => {
    try {
        const { amount, senderPhone, pin, tenderId, purpose } = req.body;

        console.log('[MOCK TELEBIRR] Processing payment:', { amount, senderPhone, tenderId, purpose });

        // Validate required fields
        if (!amount || !tenderId || !senderPhone || !pin) {
            return res.status(400).json({
                success: false,
                message: 'Amount, tenderId, phone and PIN are required'
            });
        }

        // Mock PIN validation (e.g., must be 4 digits)
        if (pin.length < 4) {
            return res.status(400).json({
                success: false,
                message: 'Invalid PIN. Must be at least 4 digits.'
            });
        }

        // 1. Generate a fake Transaction ID
        const transactionId = 'TB' + Date.now() + Math.floor(Math.random() * 1000);

        // 2. Create the "External Bank" record (The 2nd Database)
        // Convert tenderId to ObjectId if it's a valid MongoDB ID
        const mongoose = require('mongoose');

        if (!mongoose.Types.ObjectId.isValid(tenderId)) {
            console.error('[MOCK TELEBIRR] Invalid Tender ID:', tenderId);
            return res.status(400).json({
                success: false,
                message: 'Invalid Tender ID format'
            });
        }

        const tenderObjectId = new mongoose.Types.ObjectId(tenderId);

        const bankRecord = await MockTelebirrTransaction.create({
            transactionId,
            senderPhone: senderPhone || '0911223344',
            amount,
            purpose: purpose || 'Document Download Fee',
            tenderId: tenderObjectId,
            bidderId: req.user._id,
            status: 'completed'
        });

        console.log('[MOCK TELEBIRR] Bank transaction created:', transactionId);

        // 3. Create the internal Payment record - AUTO-APPROVE for document downloads
        const bidderName = req.user.profile?.fullName || req.user.username || req.user.email || 'Mock Bidder';
        const bidderEmail = req.user.email || 'mock@bidder.com';

        const payment = await Payment.create({
            bidderId: req.user._id.toString(),
            bidderName: bidderName,
            bidderEmail: bidderEmail,
            amount,
            purpose: 'document_download_fee',
            tenderId: tenderId.toString(), // Keep as string for Payment model
            paymentMethod: 'telebirr',
            transactionId, // Links to the bank record
            status: 'approved', // AUTO-APPROVE as per policy
            processedAt: new Date(),
            submittedAt: new Date()
        });

        console.log('[MOCK TELEBIRR] Payment auto-approved:', payment._id);

        // Only notify finance officers if payment is not auto-approved (future use)
        // For document downloads, we skip notification since it's auto-approved

        res.json({
            success: true,
            message: 'Payment processed and approved successfully via Telebirr',
            data: {
                transactionId,
                paymentId: payment._id,
                status: 'approved'
            }
        });

    } catch (error) {
        console.error('[MOCK TELEBIRR] Error:', error);
        console.error('[MOCK TELEBIRR] Error stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Payment failed',
            error: error.message,
            details: error.toString()
        });
    }
});

// View "Bank Statement" (Finance Officer Action)
// This simulates the Finance Officer logging into the Telebirr Merchant Portal
router.get('/statement', protect, authorize('finance_officer', 'admin'), async (req, res) => {
    try {
        const transactions = await MockTelebirrTransaction.find()
            .populate('bidderId', 'profile.fullName email')
            .populate('tenderId', 'title')
            .sort({ timestamp: -1 });

        res.json({ success: true, data: transactions });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error fetching statement', error: error.message });
    }
});

module.exports = router;
