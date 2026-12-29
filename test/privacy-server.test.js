'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createPrivacyServer } = require('../src/privacy/server');

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function request(address, { method, path, body, headers = {} }) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        host: address.address,
        port: address.port,
        path,
        method,
        headers: {
          ...(data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}),
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          let body = {};
          if (raw) {
            try {
              body = JSON.parse(raw);
            } catch {
              body = { raw };
            }
          }
          resolve({ statusCode: res.statusCode, body });
        });
      },
    );
    req.on('error', reject);
    req.end(data);
  });
}

test('happy path: a consent decision is recorded over real HTTP', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST', path: '/consent',
      body: { userId: 'user-1', formId: 'privacy-notice-v1', granted: true },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.granted, true);
  } finally {
    await close(server);
  }
});

test('failure path: consent logs not capturing events -- a malformed consent request returns 400, not a crash', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'POST', path: '/consent', body: { formId: 'privacy-notice-v1', granted: true } });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.outcome, 'invalid_submission');
  } finally {
    await close(server);
  }
});

test('happy path: user data is stored encrypted and read back correctly over real HTTP', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    const put = await request(address, {
      method: 'POST', path: '/user-data',
      body: { userId: 'user-1', field: 'email', value: 'person@example.com' },
    });
    assert.equal(put.statusCode, 200);

    const get = await request(address, { method: 'GET', path: '/user-data/user-1/email' });
    assert.equal(get.statusCode, 200);
    assert.equal(get.body.value, 'person@example.com');
  } finally {
    await close(server);
  }
});

test('failure path: reading a user-data field that was never stored returns 404, not a crash', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'GET', path: '/user-data/user-1/missing' });
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.outcome, 'not_found');
  } finally {
    await close(server);
  }
});

test('failure path: data breach -- a corrupted stored record returns a clear error, not wrong data', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'POST', path: '/user-data', body: { userId: 'user-1', field: 'ssn', value: '123-45-6789' } });

    const raw = Buffer.from(server.userDataStore.getRawCiphertext('user-1', 'ssn'), 'base64');
    raw[raw.length - 1] ^= 0xff;
    server.userDataStore.putRaw('user-1', 'ssn', raw.toString('base64'));

    const res = await request(address, { method: 'GET', path: '/user-data/user-1/ssn' });
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.outcome, 'data_integrity_error');
  } finally {
    await close(server);
  }
});

test('happy path: an admin or privacy officer can run the privacy impact assessment', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    const asAdmin = await request(address, { method: 'POST', path: '/privacy-assessment/run', headers: { 'X-User-Role': 'admin' } });
    assert.equal(asAdmin.statusCode, 200);
    assert.equal(asAdmin.body.allPassed, true);

    const asPrivacyOfficer = await request(address, { method: 'POST', path: '/privacy-assessment/run', headers: { 'X-User-Role': 'privacy_officer' } });
    assert.equal(asPrivacyOfficer.statusCode, 200);
  } finally {
    await close(server);
  }
});

test('failure path: an unauthorized role cannot run the privacy impact assessment', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'POST', path: '/privacy-assessment/run', headers: { 'X-User-Role': 'viewer' } });
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('trust: consent decisions and assessment runs both land in the audit log', async () => {
  const server = createPrivacyServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'POST', path: '/consent', body: { userId: 'user-1', formId: 'f1', granted: true } });
    await request(address, { method: 'POST', path: '/privacy-assessment/run', headers: { 'X-User-Role': 'admin' } });

    const entries = server.auditLog.all();
    assert.ok(entries.some((e) => e.operation === 'consent_recorded'));
    assert.ok(entries.some((e) => e.kind === 'privacy_impact_assessment_run'));
    for (const entry of entries) assert.ok(entry.recordedAt);
  } finally {
    await close(server);
  }
});
