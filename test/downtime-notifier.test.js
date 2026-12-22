'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDowntimeNotifier } = require('../src/notifications/downtimeNotifier');
const { createEmailSender, EmailServiceUnavailableError } = require('../src/notifications/emailSender');
const { createOnsiteBoard } = require('../src/notifications/onsiteBoard');
const { createAuditLog } = require('../src/consolidation/auditLog');

function maintenanceEvent(overrides = {}) {
  return {
    eventId: 'maint-1',
    recipients: ['alice@ntmwd.example', 'bob@ntmwd.example'],
    startsAt: '2027-01-01T02:00:00.000Z',
    endsAt: '2027-01-01T04:00:00.000Z',
    message: 'The site will be offline for scheduled maintenance.',
    ...overrides,
  };
}

function outageEvent(overrides = {}) {
  return {
    eventId: 'outage-1',
    message: 'The site is currently unreachable; we are investigating.',
    ...overrides,
  };
}

test('happy path: planned maintenance sends an email alert to every recipient', async () => {
  const sent = [];
  const emailSender = createEmailSender({ send: async (message) => { sent.push(message); return { delivered: true }; } });
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender, onsiteBoard: createOnsiteBoard(), auditLog });

  const result = await notifier.scheduleMaintenance(maintenanceEvent());

  assert.equal(result.outcome, 'sent');
  assert.equal(sent.length, 2);
  assert.deepEqual(sent.map((m) => m.to), ['alice@ntmwd.example', 'bob@ntmwd.example']);
});

test('happy path: an unexpected outage is posted as an on-site notification', () => {
  const onsiteBoard = createOnsiteBoard();
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender: createEmailSender({ send: async () => ({}) }), onsiteBoard, auditLog });

  const result = notifier.reportOutage(outageEvent());

  assert.equal(result.outcome, 'sent');
  const active = onsiteBoard.active();
  assert.equal(active.length, 1);
  assert.equal(active[0].message, outageEvent().message);
});

test('failure path: an incorrect maintenance event (end before start) is rejected, not sent', async () => {
  const sent = [];
  const emailSender = createEmailSender({ send: async (message) => { sent.push(message); return {}; } });
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender, onsiteBoard: createOnsiteBoard(), auditLog });

  const result = await notifier.scheduleMaintenance(
    maintenanceEvent({ startsAt: '2027-01-01T04:00:00.000Z', endsAt: '2027-01-01T02:00:00.000Z' }),
  );

  assert.equal(result.outcome, 'rejected');
  assert.match(result.reason, /startsAt must be before endsAt/);
  assert.equal(sent.length, 0, 'no email should be sent for an incorrect alert');
});

test('failure path: an outage event with no message is rejected, not posted', () => {
  const onsiteBoard = createOnsiteBoard();
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender: createEmailSender({ send: async () => ({}) }), onsiteBoard, auditLog });

  const result = notifier.reportOutage({ eventId: 'outage-2' });

  assert.equal(result.outcome, 'rejected');
  assert.equal(onsiteBoard.active().length, 0);
});

test('failure path: notifications not sent -- a down email provider is reported, not thrown or hung', async () => {
  const downSend = async () => { throw new Error('connection refused'); };
  const emailSender = createEmailSender({ send: downSend, maxRetries: 1 });
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender, onsiteBoard: createOnsiteBoard(), auditLog });

  const result = await notifier.scheduleMaintenance(maintenanceEvent({ recipients: ['alice@ntmwd.example'] }));

  assert.equal(result.outcome, 'partial_failure');
  assert.equal(result.results[0].outcome, 'service_unavailable');

  const failed = auditLog.all().filter((e) => e.kind === 'notification_failed');
  assert.equal(failed.length, 1);
});

test('idempotency: retrying the same maintenance eventId does not double-email a recipient', async () => {
  const sent = [];
  const emailSender = createEmailSender({ send: async (message) => { sent.push(message); return {}; } });
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender, onsiteBoard: createOnsiteBoard(), auditLog });

  await notifier.scheduleMaintenance(maintenanceEvent({ recipients: ['alice@ntmwd.example'] }));
  const second = await notifier.scheduleMaintenance(maintenanceEvent({ recipients: ['alice@ntmwd.example'] }));

  assert.equal(sent.length, 1, 'the retry must not send a second email to the same recipient for the same event');
  assert.equal(second.outcome, 'sent');
  assert.equal(second.results[0].outcome, 'duplicate_skipped');
});

test('idempotency: retrying the same outage eventId does not double-post an on-site notification', () => {
  const onsiteBoard = createOnsiteBoard();
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender: createEmailSender({ send: async () => ({}) }), onsiteBoard, auditLog });

  notifier.reportOutage(outageEvent());
  notifier.reportOutage(outageEvent());

  assert.equal(onsiteBoard.active().length, 1, 'the retry must not create a second on-site notification for the same event');
});

test('trust: notification logs capture every alert -- sent, rejected, and failed', async () => {
  const flaky = createEmailSender({
    send: async () => { throw new Error('connection refused'); },
    maxRetries: 0,
  });
  const auditLog = createAuditLog();
  const notifier = createDowntimeNotifier({ emailSender: flaky, onsiteBoard: createOnsiteBoard(), auditLog });

  await notifier.scheduleMaintenance(maintenanceEvent({ eventId: 'maint-trust', recipients: ['carol@ntmwd.example'] }));
  await notifier.scheduleMaintenance(maintenanceEvent({ eventId: '' }));
  notifier.reportOutage(outageEvent({ eventId: 'outage-trust' }));

  const entries = auditLog.all();
  const kinds = entries.map((e) => e.kind);
  assert.ok(kinds.includes('notification_failed'), 'the failed send must be logged');
  assert.ok(kinds.includes('notification_rejected'), 'the rejected event must be logged');
  assert.ok(kinds.includes('notification_sent'), 'the sent on-site notice must be logged');
  for (const entry of entries) {
    assert.ok(entry.recordedAt, 'each alert attempt must carry a timestamp');
  }
});

test('control: a non-timeout email failure is retried up to maxRetries before giving up', async () => {
  let calls = 0;
  const send = async () => { calls += 1; throw new Error('flaky'); };
  const emailSender = createEmailSender({ send, maxRetries: 2 });

  await assert.rejects(() => emailSender.sendEmail({ to: 'x' }), EmailServiceUnavailableError);
  assert.equal(calls, 3, 'one initial attempt plus 2 retries');
});
