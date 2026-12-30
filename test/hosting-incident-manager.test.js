'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  createIncidentManager,
  UnknownIncidentError,
  IncidentAlreadyResolvedError,
} = require('../src/hosting/incidentManager');
const { createAuditLog } = require('../src/consolidation/auditLog');
const { createUserDataStore } = require('../src/privacy/userDataStore');

function createFakeClock(startMs = 1000) {
  let nowMs = startMs;
  return { now: () => nowMs, advanceBy: (ms) => { nowMs += ms; } };
}

test('happy path: an incident resolved before its SLA deadline is logged as within SLA', () => {
  const auditLog = createAuditLog();
  const clock = createFakeClock();
  const manager = createIncidentManager({ auditLog, now: clock.now });

  manager.openIncident({ incidentId: 'inc-1', description: 'phishing attempt', severity: 'high' });
  clock.advanceBy(60 * 60 * 1000); // 1 hour, well inside the 24h "high" SLA
  const resolved = manager.resolveIncident('inc-1');

  assert.equal(resolved.withinSla, true);
  const breaches = auditLog.all().filter((e) => e.kind === 'security_incident_sla_breach');
  assert.equal(breaches.length, 0);
});

test('failure path: an incident resolved after its SLA deadline is reported as a breach, not hidden', () => {
  const auditLog = createAuditLog();
  const clock = createFakeClock();
  const manager = createIncidentManager({ auditLog, now: clock.now });

  manager.openIncident({ incidentId: 'inc-2', description: 'unauthorized access attempt', severity: 'critical' });
  clock.advanceBy(5 * 60 * 60 * 1000); // 5 hours, past the 4h "critical" SLA
  const resolved = manager.resolveIncident('inc-2');

  assert.equal(resolved.withinSla, false);
  const breaches = auditLog.all().filter((e) => e.kind === 'security_incident_sla_breach');
  assert.equal(breaches.length, 1);
  assert.equal(breaches[0].incidentId, 'inc-2');
});

test('failure path: an incident still open past its SLA deadline shows up as overdue, even before anyone resolves it', () => {
  const clock = createFakeClock();
  const manager = createIncidentManager({ now: clock.now });

  manager.openIncident({ incidentId: 'inc-3', description: 'malware detected', severity: 'medium' });
  assert.equal(manager.listOverdueOpenIncidents().length, 0);

  clock.advanceBy(73 * 60 * 60 * 1000); // past the 72h "medium" SLA
  const overdue = manager.listOverdueOpenIncidents();
  assert.equal(overdue.length, 1);
  assert.equal(overdue[0].incidentId, 'inc-3');
});

test('idempotent: re-opening an incident already on file returns the existing record instead of resetting its clock', () => {
  const clock = createFakeClock();
  const manager = createIncidentManager({ now: clock.now });

  const first = manager.openIncident({ incidentId: 'inc-4', description: 'ddos attempt', severity: 'high' });
  clock.advanceBy(1000);
  const second = manager.openIncident({ incidentId: 'inc-4', description: 'ddos attempt (duplicate report)', severity: 'high' });

  assert.equal(second.openedAt, first.openedAt);
  assert.equal(second.slaDeadlineAt, first.slaDeadlineAt);
});

test('rejects resolving an incident twice', () => {
  const manager = createIncidentManager();
  manager.openIncident({ incidentId: 'inc-5', description: 'lost laptop', severity: 'medium' });
  manager.resolveIncident('inc-5');
  assert.throws(() => manager.resolveIncident('inc-5'), IncidentAlreadyResolvedError);
});

test('rejects resolving an incident that was never opened', () => {
  const manager = createIncidentManager();
  assert.throws(() => manager.resolveIncident('no-such-incident'), UnknownIncidentError);
});

test('rejects an unknown severity rather than silently applying no SLA at all', () => {
  const manager = createIncidentManager();
  assert.throws(
    () => manager.openIncident({ incidentId: 'inc-6', description: 'x', severity: 'catastrophic' }),
    TypeError,
  );
});

test('trust: the incident description is encrypted at rest, reusing STORY-007 directly', () => {
  const dataStore = createUserDataStore();
  const manager = createIncidentManager({ dataStore });

  manager.openIncident({ incidentId: 'inc-7', description: 'sensitive breach details', severity: 'high' });

  const raw = dataStore.getRawCiphertext('inc-7', 'description');
  assert.ok(raw);
  assert.ok(!raw.toString().includes('sensitive breach details'));
  assert.equal(manager.getDescription('inc-7'), 'sensitive breach details');
});

test('trust: hosting logs capture both the open and resolve of a security incident', () => {
  const auditLog = createAuditLog();
  const manager = createIncidentManager({ auditLog });

  manager.openIncident({ incidentId: 'inc-8', description: 'suspicious login', severity: 'high' });
  manager.resolveIncident('inc-8');

  const kinds = auditLog.all().map((e) => e.kind);
  assert.ok(kinds.includes('security_incident_opened'));
  assert.ok(kinds.includes('security_incident_resolved'));
});
