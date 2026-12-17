'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createConsolidator } = require('../src/consolidation/consolidate');

test('happy path: a known legacy subdomain redirects into the single domain, subdomain retained', () => {
  const { resolve } = createConsolidator();
  const result = resolve('wylie.ntmwd-public.example');
  assert.equal(result.redirected, true);
  assert.equal(result.status, 301);
  assert.equal(result.location, 'https://wylie.ntmwd.com');
});

test('happy path: a bare legacy domain redirects to the consolidated domain', () => {
  const { resolve } = createConsolidator();
  const result = resolve('ntmwd-district.example');
  assert.equal(result.redirected, true);
  assert.equal(result.location, 'https://ntmwd.com');
});

test('failure path: an unmapped subdomain does not redirect, and the miss is logged', () => {
  const { resolve, auditLog } = createConsolidator();
  const result = resolve('unknown-town.ntmwd-public.example');
  assert.equal(result.redirected, false);
  assert.equal(result.status, 404);

  const entries = auditLog.all();
  const missEntry = entries.find((e) => e.hostname === 'unknown-town.ntmwd-public.example');
  assert.ok(missEntry, 'the miss must be captured in the audit log');
  assert.equal(missEntry.outcome, 'not_mapped');
});

test('audit trail: every resolution, hit or miss, is recorded with a timestamp', () => {
  const { resolve, auditLog } = createConsolidator();
  resolve('wylie.ntmwd-public.example');
  resolve('nope.example');
  const entries = auditLog.all();
  assert.equal(entries.length, 2);
  for (const entry of entries) {
    assert.ok(entry.recordedAt, 'each entry must carry a timestamp');
  }
});
