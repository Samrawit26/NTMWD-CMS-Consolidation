'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createConsentManager, ConsentFormError } = require('../src/privacy/consentManager');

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

test('happy path: a granted consent is logged', () => {
  const auditLog = createMemoryAuditLog();
  const manager = createConsentManager({ auditLog });

  const result = manager.recordConsent({ userId: 'user-1', formId: 'privacy-notice-v1', granted: true });

  assert.deepEqual(result, { userId: 'user-1', formId: 'privacy-notice-v1', granted: true });
  const entries = auditLog.all();
  assert.equal(entries.length, 1);
  assert.equal(entries[0].outcome, 'logged');
  assert.equal(entries[0].granted, true);
  assert.ok(entries[0].recordedAt);
});

test('happy path: a declined consent is logged too, not just an acceptance', () => {
  const auditLog = createMemoryAuditLog();
  const manager = createConsentManager({ auditLog });

  manager.recordConsent({ userId: 'user-1', formId: 'marketing-opt-in', granted: false });

  const entry = auditLog.all()[0];
  assert.equal(entry.granted, false);
  assert.equal(entry.outcome, 'logged');
});

test('failure path: consent logs not capturing events -- a malformed submission is still logged, as invalid', () => {
  const auditLog = createMemoryAuditLog();
  const manager = createConsentManager({ auditLog });

  assert.throws(() => manager.recordConsent({ userId: '', formId: 'privacy-notice-v1', granted: true }), ConsentFormError);
  assert.throws(() => manager.recordConsent({ userId: 'user-1', formId: '', granted: true }), ConsentFormError);
  assert.throws(() => manager.recordConsent({ userId: 'user-1', formId: 'privacy-notice-v1', granted: 'yes' }), ConsentFormError);

  const entries = auditLog.all();
  assert.equal(entries.length, 3);
  for (const entry of entries) {
    assert.equal(entry.outcome, 'invalid_submission');
    assert.ok(entry.recordedAt);
  }
});
