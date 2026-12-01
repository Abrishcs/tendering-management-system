const express = require('express');
const router = express.Router();
const Tender = require('../models/Tender');
const Bid = require('../models/Bid');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

// @desc    Get advanced analytics data
// @route   GET /api/analytics/dashboard
// @access  Private/Admin
router.get('/dashboard', protect, authorize('admin'), async (req, res) => {
    try {
        // 1. Budget Analytics
        const tenders = await Tender.find({});
        const totalBudget = tenders.reduce((sum, t) => sum + (t.budget || 0), 0);

        const awardedBids = await Bid.find({ status: 'awarded' });
        const totalSpent = awardedBids.reduce((sum, b) => sum + (b.proposedAmount || 0), 0);

        const budgetData = [
            { name: 'Spent', value: totalSpent },
            { name: 'Remaining', value: Math.max(0, totalBudget - totalSpent) }
        ];

        // 2. Bids per Category
        const categoryStats = await Tender.aggregate([
            {
                $group: {
                    _id: '$category',
                    count: { $sum: 1 }
                }
            },
            {
                $project: {
                    name: '$_id',
                    value: '$count',
                    _id: 0
                }
            }
        ]);

        // 3. Bidder Success Rate (Top 5 Bidders)
        const bidderStats = await Bid.aggregate([
            {
                $group: {
                    _id: '$bidderId',
                    name: { $first: '$bidderName' },
                    totalBids: { $sum: 1 },
                    wonBids: {
                        $sum: { $cond: [{ $eq: ['$status', 'awarded'] }, 1, 0] }
                    }
                }
            },
            {
                $project: {
                    name: 1,
                    total: '$totalBids',
                    won: '$wonBids',
                    rate: {
                        $cond: [
                            { $eq: ['$totalBids', 0] },
                            0,
                            {
                                $multiply: [
                                    { $divide: ['$wonBids', '$totalBids'] },
                                    100
                                ]
                            }
                        ]
                    }
                }
            },
            { $sort: { rate: -1 } },
            { $limit: 5 }
        ]);

        // 4. Monthly Trend (Last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

        const monthlyTrend = await Tender.aggregate([
            {
                $match: {
                    createdAt: { $gte: sixMonthsAgo }
                }
            },
            {
                $group: {
                    _id: {
                        month: { $month: '$createdAt' },
                        year: { $year: '$createdAt' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        res.json({
            success: true,
            data: {
                budget: budgetData,
                categories: categoryStats,
                bidderSuccess: bidderStats,
                monthlyTrend,
                summary: {
                    totalBudget,
                    totalSpent,
                    remainingBudget: totalBudget - totalSpent
                }
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching analytics',
            error: error.message
        });
    }
});

module.exports = router;
