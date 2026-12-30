'use strict';

const { createAuditLog } = require('../consolidation/auditLog');

// Acceptance criterion 3 (portal usage analytics are collected): every
// portal usage event is written to the audit log, reusing createAuditLog
// from STORY-001 rather than a separate analytics pipeline. A malformed
// event is still logged, as invalid, not dropped before it reaches the
// log -- the "usage analytics not capturing events" failure path, the
// same shape as STORY-007's consentManager.js.
class PortalEventError extends Error {}

const EVENT_TYPES = ['portal_view', 'document_view', 'document_upload'];

function createUsageAnalytics({ auditLog = createAuditLog() } = {}) {
  function recordEvent({ userId, eventType, docId } = {}) {
    if (typeof userId !== 'string' || userId.trim() === '') {
      auditLog.record({
        operation: 'portal_usage', userId: userId ?? null, eventType: eventType ?? null, docId: docId ?? null,
        outcome: 'invalid_event', error: 'userId is required',
      });
      throw new PortalEventError('userId is required');
    }
    if (!EVENT_TYPES.includes(eventType)) {
      auditLog.record({
        operation: 'portal_usage', userId, eventType: eventType ?? null, docId: docId ?? null,
        outcome: 'invalid_event', error: `eventType "${eventType}" is not one of: ${EVENT_TYPES.join(', ')}`,
      });
      throw new PortalEventError(`eventType "${eventType}" is not one of: ${EVENT_TYPES.join(', ')}`);
    }

    auditLog.record({ operation: 'portal_usage', userId, eventType, docId: docId ?? null, outcome: 'collected' });
    return { userId, eventType, docId: docId ?? null };
  }

  return { recordEvent, auditLog };
}

module.exports = { createUsageAnalytics, PortalEventError, EVENT_TYPES };
