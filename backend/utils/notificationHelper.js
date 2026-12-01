const Notification = require('../models/Notification');
const User = require('../models/User');
const { sendEmail } = require('./email');
const socketUtil = require('../socket');

/**
 * Create a notification for a specific user
 */
async function createNotification(userId, type, title, message, relatedId = null, relatedType = null) {
    try {
        // console.log('Creating notification for:', userId);
        const user = await User.findById(userId);
        if (!user) {
            console.error('User not found for notification:', userId);
            return null;
        }

        const notification = await Notification.create({
            userId,
            userRole: user.role,
            type,
            title,
            message,
            relatedId,
            relatedType
        });
        // console.log('Notification created in DB:', notification._id);

        // 1. Send Real-time Notification via Socket.io
        try {
            const io = socketUtil.getIO();
            io.to(userId.toString()).emit('notification', notification);
        } catch (socketError) {
            // console.warn('Socket.io warning (expected in scripts):', socketError.message);
        }

        // 2. Send Email Notification
        if (user.email) {
            try {
                await sendEmail({
                    to: user.email,
                    subject: `WSU Tender Notification: ${title}`,
                    text: `${message}\n\nLog in to view details.`
                });
                console.log(`📧 Email sent to ${user.email}`);
            } catch (emailError) {
                console.error('Failed to send email notification:', emailError.message);
            }
        }

        return notification;
    } catch (error) {
        console.error('Error creating notification:', error.message);
        console.error(error.stack);
        return null;
    }
}

/**
 * Notify all users with specific roles
 */
async function notifyRoles(roles, type, title, message, relatedId = null, relatedType = null) {
    try {
        const users = await User.find({ role: { $in: roles }, status: { $in: ['active', 'approved'] } });

        const notifications = await Promise.all(
            users.map(user =>
                createNotification(user._id, type, title, message, relatedId, relatedType)
            )
        );

        return notifications.filter(n => n !== null);
    } catch (error) {
        console.error('Error notifying roles:', error);
        return [];
    }
}

/**
 * Notify all admins
 */
async function notifyAdmins(type, title, message, relatedId = null, relatedType = null) {
    return notifyRoles(['admin'], type, title, message, relatedId, relatedType);
}

/**
 * Notify all purchasing officers
 */
async function notifyPurchasingOfficers(type, title, message, relatedId = null, relatedType = null) {
    return notifyRoles(['purchasing_officer'], type, title, message, relatedId, relatedType);
}

/**
 * Notify all finance officers
 */
async function notifyFinanceOfficers(type, title, message, relatedId = null, relatedType = null) {
    return notifyRoles(['finance_officer'], type, title, message, relatedId, relatedType);
}

/**
 * Notify all bidders
 */
async function notifyBidders(type, title, message, relatedId = null, relatedType = null) {
    return notifyRoles(['bidder'], type, title, message, relatedId, relatedType);
}

/**
 * Notify all tender committee members
 */
async function notifyCommittee(type, title, message, relatedId = null, relatedType = null) {
    return notifyRoles(['tender_committee'], type, title, message, relatedId, relatedType);
}

/**
 * Notify all technical evaluators
 */
async function notifyTechnicalEvaluators(type, title, message, relatedId = null, relatedType = null) {
    return notifyRoles(['technical_evaluator'], type, title, message, relatedId, relatedType);
}

module.exports = {
    createNotification,
    notifyRoles,
    notifyAdmins,
    notifyPurchasingOfficers,
    notifyFinanceOfficers,
    notifyBidders,
    notifyCommittee,
    notifyTechnicalEvaluators
};
