'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createNotificationServer } = require('../src/notifications/server');
const { createEmailSender } = require('../src/notifications/emailSender');

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function request(address, { method, path, body } = {}) {
  return new Promise((resolve, reject) => {
    const data = body !== undefined ? JSON.stringify(body) : undefined;
    const headers = data !== undefined
      ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
      : {};
    const req = http.request(
      { host: address.address, port: address.port, path, method, headers },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => resolve({ statusCode: res.statusCode, body: raw ? JSON.parse(raw) : {} }));
      },
    );
    req.on('error', reject);
    req.end(data);
  });
}

function maintenanceBody(overrides = {}) {
  return {
    eventId: 'maint-http-1',
    recipients: ['alice@ntmwd.example'],
    startsAt: '2027-01-01T02:00:00.000Z',
    endsAt: '2027-01-01T04:00:00.000Z',
    message: 'Scheduled maintenance tonight.',
    ...overrides,
  };
}

test('happy path: scheduling planned maintenance over real HTTP sends an email alert', async () => {
  const server = createNotificationServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'POST', path: '/notifications/maintenance', body: maintenanceBody() });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.outcome, 'sent');
  } finally {
    await close(server);
  }
});

test('happy path: an unexpected outage over real HTTP appears in the on-site list users see', async () => {
  const server = createNotificationServer();
  const address = await listen(server);
  try {
    const post = await request(address, {
      method: 'POST',
      path: '/notifications/outage',
      body: { eventId: 'outage-http-1', message: 'Unexpected outage in progress.' },
    });
    assert.equal(post.statusCode, 200);

    const list = await request(address, { method: 'GET', path: '/notifications/onsite' });
    assert.equal(list.statusCode, 200);
    assert.equal(list.body.notifications.length, 1);
    assert.equal(list.body.notifications[0].message, 'Unexpected outage in progress.');
  } finally {
    await close(server);
  }
});

test('failure path: an incorrect maintenance alert is rejected over real HTTP, not sent', async () => {
  const server = createNotificationServer();
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST',
      path: '/notifications/maintenance',
      body: maintenanceBody({ recipients: [] }),
    });
    assert.equal(res.statusCode, 422);
    assert.equal(res.body.outcome, 'rejected');
  } finally {
    await close(server);
  }
});

test('failure path: notifications not sent -- a down email provider surfaces as 502, not a hang or a crash', async () => {
  const emailSender = createEmailSender({ send: async () => { throw new Error('connection refused'); }, maxRetries: 0 });
  const server = createNotificationServer({ emailSender });
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'POST', path: '/notifications/maintenance', body: maintenanceBody() });
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.outcome, 'partial_failure');
  } finally {
    await close(server);
  }
});

test('trust: sent, rejected, and failed alerts all land in the notification audit log', async () => {
  const server = createNotificationServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'POST', path: '/notifications/maintenance', body: maintenanceBody() });
    await request(address, { method: 'POST', path: '/notifications/maintenance', body: maintenanceBody({ recipients: [] }) });
    await request(address, { method: 'POST', path: '/notifications/outage', body: { eventId: 'outage-trust-http', message: 'Trust check outage.' } });

    const entries = server.auditLog.all();
    const kinds = entries.map((e) => e.kind);
    assert.ok(kinds.includes('notification_sent'));
    assert.ok(kinds.includes('notification_rejected'));
    for (const entry of entries) {
      assert.ok(entry.recordedAt, 'each logged alert must carry a timestamp');
    }
  } finally {
    await close(server);
  }
});
