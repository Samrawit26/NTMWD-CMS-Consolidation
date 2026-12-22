'use strict';

const { EmailTimeoutError, EmailServiceUnavailableError } = require('./emailSender');

// Validates a planned-maintenance event before any email is sent --
// "incorrect downtime alerts" must be caught here, not discovered by users
// getting a bad notification (STORY-006 failure path).
function validateMaintenanceEvent(event) {
  const { eventId, recipients, startsAt, endsAt, message } = event || {};
  if (!eventId) return 'missing eventId';
  if (!Array.isArray(recipients) || recipients.length === 0) return 'recipients must be a non-empty list';
  if (!startsAt || !endsAt) return 'startsAt and endsAt are required';
  if (Number.isNaN(new Date(startsAt).getTime()) || Number.isNaN(new Date(endsAt).getTime())) {
    return 'startsAt and endsAt must be valid dates';
  }
  if (new Date(startsAt).getTime() >= new Date(endsAt).getTime()) return 'startsAt must be before endsAt';
  if (!message) return 'message is required';
  return null;
}

function validateOutageEvent(event) {
  const { eventId, message } = event || {};
  if (!eventId) return 'missing eventId';
  if (!message) return 'message is required';
  return null;
}

// Wraps emailSender.sendEmail() and onsiteBoard.post() with per-event
// idempotency and an audit-log entry for every attempt, sent or not -- so
// "notification logs capture all alerts sent" holds for failures and
// rejections too, not just successes (mirrors authenticateAndLog.js /
// authorizeAndLog.js).
function createDowntimeNotifier({ emailSender, onsiteBoard, auditLog }) {
  const sentTo = new Set(); // `${eventId}:${recipient}` already sent, for idempotent retries

  async function scheduleMaintenance(event) {
    const reason = validateMaintenanceEvent(event);
    if (reason) {
      auditLog.record({
        kind: 'notification_rejected',
        channel: 'email',
        eventId: (event && event.eventId) || null,
        outcome: 'rejected',
        reason,
      });
      return { outcome: 'rejected', reason };
    }

    const { eventId, recipients, startsAt, endsAt, message } = event;
    const results = [];
    for (const recipient of recipients) {
      const key = `${eventId}:${recipient}`;
      if (sentTo.has(key)) {
        results.push({ recipient, outcome: 'duplicate_skipped' });
        continue;
      }
      try {
        // eslint-disable-next-line no-await-in-loop -- each recipient's
        // send must be logged individually; recipients are a handful per
        // maintenance event, not a bulk job.
        await emailSender.sendEmail({
          to: recipient,
          subject: 'Scheduled maintenance',
          body: message,
          startsAt,
          endsAt,
          idempotencyKey: key,
        });
        sentTo.add(key);
        auditLog.record({ kind: 'notification_sent', channel: 'email', eventId, recipient, outcome: 'sent' });
        results.push({ recipient, outcome: 'sent' });
      } catch (err) {
        const outcome = err instanceof EmailTimeoutError
          ? 'timeout'
          : err instanceof EmailServiceUnavailableError
            ? 'service_unavailable'
            : 'error';
        auditLog.record({
          kind: 'notification_failed', channel: 'email', eventId, recipient, outcome, error: err.message,
        });
        results.push({ recipient, outcome });
      }
    }

    const allDelivered = results.every((r) => r.outcome === 'sent' || r.outcome === 'duplicate_skipped');
    return { outcome: allDelivered ? 'sent' : 'partial_failure', results };
  }

  function reportOutage(event) {
    const reason = validateOutageEvent(event);
    if (reason) {
      auditLog.record({
        kind: 'notification_rejected',
        channel: 'onsite',
        eventId: (event && event.eventId) || null,
        outcome: 'rejected',
        reason,
      });
      return { outcome: 'rejected', reason };
    }

    const { eventId, message, startedAt } = event;
    const { notification, duplicate } = onsiteBoard.post(eventId, {
      message,
      startedAt: startedAt || new Date().toISOString(),
    });
    auditLog.record({
      kind: duplicate ? 'notification_duplicate_skipped' : 'notification_sent',
      channel: 'onsite',
      eventId,
      outcome: duplicate ? 'duplicate_skipped' : 'sent',
    });
    return { outcome: 'sent', notification, duplicate };
  }

  return { scheduleMaintenance, reportOutage };
}

module.exports = { createDowntimeNotifier, validateMaintenanceEvent, validateOutageEvent };
