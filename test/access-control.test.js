'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { authorize, authorizeAndLog } = require('../src/access-control/authorize');
const { ACTIONS } = require('../src/access-control/roles');
const { createAuditLog } = require('../src/consolidation/auditLog');

test('happy path: a content_manager may edit content', () => {
  assert.equal(authorize('content_manager', ACTIONS.EDIT_CONTENT), true);
});

test('happy path: a viewer may view content', () => {
  assert.equal(authorize('viewer', ACTIONS.VIEW_CONTENT), true);
});

test('failure path: unauthorized access -- a viewer may not edit content', () => {
  assert.equal(authorize('viewer', ACTIONS.EDIT_CONTENT), false);
});

test('failure path: incorrect role assignment -- an unrecognized role is denied, not defaulted', () => {
  assert.equal(authorize('superadmin', ACTIONS.VIEW_CONTENT), false);
  assert.equal(authorize(undefined, ACTIONS.VIEW_CONTENT), false);
});

test('trust: every access attempt is logged, granted or denied', () => {
  const auditLog = createAuditLog();

  authorizeAndLog({ role: 'content_manager', action: ACTIONS.EDIT_CONTENT, auditLog });
  authorizeAndLog({ role: 'viewer', action: ACTIONS.EDIT_CONTENT, auditLog });

  const entries = auditLog.all();
  assert.equal(entries.length, 2);
  assert.equal(entries[0].granted, true);
  assert.equal(entries[1].granted, false);
  for (const entry of entries) {
    assert.ok(entry.recordedAt, 'each attempt must carry a timestamp');
    assert.equal(entry.kind, 'access_attempt');
  }
});

test('trust: a denied attempt with a missing role is still logged, with role recorded as null', () => {
  const auditLog = createAuditLog();
  authorizeAndLog({ role: undefined, action: ACTIONS.VIEW_CONTENT, auditLog });
  const [entry] = auditLog.all();
  assert.equal(entry.granted, false);
  assert.equal(entry.role, null);
});
