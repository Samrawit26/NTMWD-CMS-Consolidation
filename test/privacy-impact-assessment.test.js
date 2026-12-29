'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { runPrivacyImpactAssessment, buildChecks } = require('../src/privacy/privacyImpactAssessment');
const { createAuditLog } = require('../src/consolidation/auditLog');

test('happy path: the real privacy checklist passes against this build today', () => {
  const auditLog = createAuditLog();
  const { allPassed, results } = runPrivacyImpactAssessment(auditLog);
  assert.equal(allPassed, true);
  assert.equal(results.length, 3);
  for (const r of results) assert.equal(r.passed, true);
});

test('failure path: a privacy control that is not actually met is reported, not hidden behind an always-true result', () => {
  const auditLog = createAuditLog();
  const checks = [
    { name: 'user_data_encrypted_at_rest', run: () => true, detail: 'ok' },
    { name: 'deliberately_failing_control', run: () => false, detail: 'simulates an unmet control' },
  ];
  const { allPassed, results } = runPrivacyImpactAssessment(auditLog, checks);
  assert.equal(allPassed, false);
  assert.equal(results.find((r) => r.name === 'deliberately_failing_control').passed, false);
});

test('failure path: a check that throws is treated as failed, not as a pass', () => {
  const auditLog = createAuditLog();
  const checks = [{ name: 'broken_check', run: () => { throw new Error('boom'); }, detail: 'n/a' }];
  const { allPassed, results } = runPrivacyImpactAssessment(auditLog, checks);
  assert.equal(allPassed, false);
  assert.equal(results[0].passed, false);
});

test('trust: every check and the overall run are captured in the audit log', () => {
  const auditLog = createAuditLog();
  runPrivacyImpactAssessment(auditLog);

  const entries = auditLog.all();
  const checkEntries = entries.filter((e) => e.kind === 'privacy_impact_check');
  const runEntries = entries.filter((e) => e.kind === 'privacy_impact_assessment_run');

  assert.equal(checkEntries.length, buildChecks().length);
  assert.equal(runEntries.length, 1);
  assert.equal(runEntries[0].allPassed, true);
  for (const entry of entries) assert.ok(entry.recordedAt);
});
