const Tender = require('../models/Tender');
const { notifyBidders, notifyCommittee, notifyTechnicalEvaluators } = require('./notificationHelper');

/**
 * Auto-Close Tenders Cron Job
 * 
 * This function should be called periodically (e.g., every hour or daily)
 * to automatically update tender status to "closed" after the closing date.
 * 
 * Usage:
 * - Run manually: node -e "require('./utils/tenderCron').closeExpiredTenders()"
 * - Use node-cron: cron.schedule('0 * * * *', () => { require('./utils/tenderCron').closeExpiredTenders() })
 * - Use setInterval: setInterval(() => { require('./utils/tenderCron').closeExpiredTenders() }, 3600000)
 */
async function closeExpiredTenders() {
  try {
    const now = new Date();
    console.log(`[Tender Cron] Checking for expired tenders at ${now.toISOString()}`);

    // Find tenders that are past closing date but not yet marked as closed
    const expiredTenders = await Tender.find({
      closingDate: { $lte: now },
      status: { $ne: 'closed' }
    });

    if (expiredTenders.length === 0) {
      console.log('[Tender Cron] No expired tenders found');
      return { closed: 0, message: 'No tenders to close' };
    }

    console.log(`[Tender Cron] Found ${expiredTenders.length} expired tender(s)`);

    // Close each expired tender
    const results = await Promise.all(
      expiredTenders.map(async (tender) => {
        try {
          tender.status = 'closed';
          await tender.save();

          // Send notifications to all stakeholders
          await notifyBidders(
            'tender_closed',
            'Tender Closed',
            `The tender "${tender.title}" has been closed.`,
            tender._id.toString(),
            'tender'
          );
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

          console.log(`[Tender Cron] ✅ Closed tender: ${tender.title} (ID: ${tender._id})`);
          return { success: true, tenderId: tender._id, title: tender.title };
        } catch (error) {
          console.error(`[Tender Cron] ❌ Error closing tender ${tender._id}:`, error.message);
          return { success: false, tenderId: tender._id, error: error.message };
        }
      })
    );

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    console.log(`[Tender Cron] Summary: ${successful} closed, ${failed} failed`);

    return {
      closed: successful,
      failed: failed,
      total: expiredTenders.length,
      details: results
    };
  } catch (error) {
    console.error('[Tender Cron] ❌ Simple error:', error);
    throw error;
  } finally {
    // Always check for reminders and expired awards
    await sendDeadlineReminders();
    await checkExpiredAwards();
  }
}

/**
 * Send reminders for tenders closing in less than 24 hours
 */
async function sendDeadlineReminders() {
  try {
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Find tenders closing in the next 24 hours that haven't had a reminder sent
    const tendersDueSoon = await Tender.find({
      closingDate: { $gt: now, $lte: tomorrow },
      status: 'open',
      deadlineReminderSent: { $ne: true }
    });

    if (tendersDueSoon.length === 0) return;

    console.log(`[Tender Cron] Found ${tendersDueSoon.length} tenders due soon. Sending reminders...`);

    const { notifyBidders } = require('./notificationHelper');

    for (const tender of tendersDueSoon) {
      // Notify all bidders
      await notifyBidders(
        'deadline_reminder',
        '⏳ Tender Deadline Approaching',
        `The tender "${tender.title}" closes in less than 24 hours. Submit your bid soon!`,
        tender._id.toString(),
        'tender'
      );

      // Mark as reminder sent
      tender.deadlineReminderSent = true;
      await tender.save();
      console.log(`[Tender Cron] Sent reminder for: ${tender.title}`);
    }
  } catch (error) {
    console.error('[Tender Cron] Error sending reminders:', error.message);
  }
}

/**
 * Check for expired award offers (24h deadline)
 */
async function checkExpiredAwards() {
  try {
    const Bid = require('../models/Bid');
    const now = new Date();

    const expiredAwards = await Bid.find({
      awardStatus: 'pending_acceptance',
      acceptanceDeadline: { $lte: now }
    }).populate('tender');

    if (expiredAwards.length === 0) return;

    console.log(`[Award Cron] Found ${expiredAwards.length} expired awards`);

    const { notifyPurchasingOfficers, createNotification } = require('./notificationHelper');

    for (const bid of expiredAwards) {
      bid.awardStatus = 'expired';
      bid.status = 'rejected';
      bid.technicalComments = (bid.technicalComments || '') + '\n[System] Award expired due to non-acceptance within 24 hours.';
      await bid.save();

      // Notify Bidder
      if (bid.bidderId) {
        await createNotification(
          bid.bidderId,
          'award_expired',
          '❌ Award Offer Expired',
          `The acceptance period for the tender "${bid.tender?.title}" has expired. The award has been revoked.`,
          bid._id.toString(),
          'bid'
        );
      }

      // Notify Purchasing Officer
      await notifyPurchasingOfficers(
        'award_expired_officer',
        '⚠️ Award Offer Expired',
        `The bidder ${bid.bidderName} failed to accept the award for "${bid.tender?.title}" within 24 hours. Please select the next best bidder.`,
        bid._id.toString(),
        'bid'
      );

      console.log(`[Award Cron] Expired award for bid ${bid._id}`);
    }

  } catch (error) {
    console.error('[Award Cron] Error checking expired awards:', error);
  }
}

/**
 * Check if a specific tender should be closed
 */
async function checkAndCloseTender(tenderId) {
  try {
    const tender = await Tender.findById(tenderId);
    if (!tender) {
      throw new Error('Tender not found');
    }

    const now = new Date();
    const closingDate = new Date(tender.closingDate);

    if (now >= closingDate && tender.status !== 'closed') {
      tender.status = 'closed';
      await tender.save();
      await notifyBidders(
        'tender_closed',
        'Tender Closed',
        `The tender "${tender.title}" has been closed.`,
        tender._id.toString(),
        'tender'
      );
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
      return { closed: true, tender };
    }

    return { closed: false, tender };
  } catch (error) {
    console.error(`[Tender Cron] Error checking tender ${tenderId}:`, error);
    throw error;
  }
}

module.exports = {
  closeExpiredTenders,
  checkAndCloseTender,
  checkExpiredAwards
};





