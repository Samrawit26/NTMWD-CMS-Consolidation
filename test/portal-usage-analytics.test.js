'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createUsageAnalytics, PortalEventError } = require('../src/portal/usageAnalytics');

function createMemoryAuditLog() {
  const entries = [];
  return {
    record(event) {
      entries.push({ ...event, recordedAt: new Date().toISOString() });
    },
    all() {
      return entries.slice();
    },
  };
}

test('happy path: a portal view is collected', () => {
  const auditLog = createMemoryAuditLog();
  const analytics = createUsageAnalytics({ auditLog });

  const result = analytics.recordEvent({ userId: 'user-1', eventType: 'portal_view' });

  assert.equal(result.eventType, 'portal_view');
  const entry = auditLog.all()[0];
  assert.equal(entry.outcome, 'collected');
  assert.ok(entry.recordedAt);
});

test('happy path: a document view and a document upload are both collected', () => {
  const auditLog = createMemoryAuditLog();
  const analytics = createUsageAnalytics({ auditLog });

  analytics.recordEvent({ userId: 'user-1', eventType: 'document_view', docId: 'doc-1' });
  analytics.recordEvent({ userId: 'user-1', eventType: 'document_upload', docId: 'doc-2' });

  const entries = auditLog.all();
  assert.equal(entries.length, 2);
  assert.equal(entries[0].docId, 'doc-1');
  assert.equal(entries[1].docId, 'doc-2');
});

test('failure path: usage analytics not capturing events -- an invalid event is still logged, as invalid', () => {
  const auditLog = createMemoryAuditLog();
  const analytics = createUsageAnalytics({ auditLog });

  assert.throws(() => analytics.recordEvent({ userId: '', eventType: 'portal_view' }), PortalEventError);
  assert.throws(() => analytics.recordEvent({ userId: 'user-1', eventType: 'not_a_real_event' }), PortalEventError);

  const entries = auditLog.all();
  assert.equal(entries.length, 2);
  for (const entry of entries) {
    assert.equal(entry.outcome, 'invalid_event');
    assert.ok(entry.recordedAt);
  }
});
