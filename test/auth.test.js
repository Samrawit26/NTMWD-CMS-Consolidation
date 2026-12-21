'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createIdentityProvider } = require('../src/auth/identityProvider');
const { verifyCredentials } = require('../src/auth/credentialStore');
const { authenticateAndLog } = require('../src/auth/authenticate');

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

test('happy path: a user with valid credentials is authenticated', async () => {
  const provider = createIdentityProvider({ verify: verifyCredentials });
  const auditLog = createMemoryAuditLog();
  const result = await authenticateAndLog({
    username: 'admin',
    password: 'demo-admin-pass',
    provider,
    auditLog,
  });
  assert.equal(result.outcome, 'authenticated');
  assert.equal(result.granted, true);
});

test('failure path: a user with invalid credentials is denied', async () => {
  const provider = createIdentityProvider({ verify: verifyCredentials });
  const auditLog = createMemoryAuditLog();
  const result = await authenticateAndLog({
    username: 'admin',
    password: 'wrong-password',
    provider,
    auditLog,
  });
  assert.equal(result.outcome, 'invalid_credentials');
  assert.equal(result.granted, false);
});

test('failure path: an unrecognized username is denied, not errored', async () => {
  const provider = createIdentityProvider({ verify: verifyCredentials });
  const auditLog = createMemoryAuditLog();
  const result = await authenticateAndLog({
    username: 'nobody',
    password: 'anything',
    provider,
    auditLog,
  });
  assert.equal(result.outcome, 'invalid_credentials');
});

test('failure path: network timeout -- a slow identity provider times out rather than hanging', async () => {
  const slowVerify = () => new Promise((resolve) => setTimeout(() => resolve(true), 50));
  const provider = createIdentityProvider({ verify: slowVerify, timeoutMs: 10 });
  const auditLog = createMemoryAuditLog();
  const result = await authenticateAndLog({ username: 'admin', password: 'x', provider, auditLog });
  assert.equal(result.outcome, 'timeout');
  assert.equal(result.granted, false);
});

test('failure path: authentication service unavailable -- capped retries, then a clear failure instead of an unbounded wait', async () => {
  let calls = 0;
  const flakyVerify = () => {
    calls += 1;
    throw new Error('connection refused');
  };
  const provider = createIdentityProvider({ verify: flakyVerify, maxRetries: 2 });
  const auditLog = createMemoryAuditLog();
  const result = await authenticateAndLog({ username: 'admin', password: 'x', provider, auditLog });
  assert.equal(result.outcome, 'service_unavailable');
  assert.equal(calls, 3); // 1 attempt + 2 capped retries, never unbounded
});

test('trust: every authentication attempt is logged with a timestamp and user ID, granted or denied', async () => {
  const provider = createIdentityProvider({ verify: verifyCredentials });
  const auditLog = createMemoryAuditLog();

  await authenticateAndLog({ username: 'admin', password: 'demo-admin-pass', provider, auditLog });
  await authenticateAndLog({ username: 'admin', password: 'wrong-password', provider, auditLog });

  const entries = auditLog.all();
  assert.equal(entries.length, 2);

  assert.equal(entries[0].granted, true);
  assert.equal(entries[0].userId, 'admin');
  assert.ok(entries[0].recordedAt);

  assert.equal(entries[1].granted, false);
  assert.equal(entries[1].userId, 'admin');
  assert.ok(entries[1].recordedAt);
});
