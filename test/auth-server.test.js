'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createAuthServer } = require('../src/auth/server');
const { createIdentityProvider } = require('../src/auth/identityProvider');
const { verifyCredentials } = require('../src/auth/credentialStore');

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function postLogin(address, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req = http.request(
      {
        host: address.address,
        port: address.port,
        path: '/login',
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
      },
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

test('happy path: valid credentials are authenticated over real HTTP', async () => {
  const server = createAuthServer({ provider: createIdentityProvider({ verify: verifyCredentials }) });
  const address = await listen(server);
  try {
    const res = await postLogin(address, { username: 'admin', password: 'demo-admin-pass' });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.outcome, 'authenticated');
  } finally {
    await close(server);
  }
});

test('failure path: invalid credentials are denied over real HTTP', async () => {
  const server = createAuthServer({ provider: createIdentityProvider({ verify: verifyCredentials }) });
  const address = await listen(server);
  try {
    const res = await postLogin(address, { username: 'admin', password: 'wrong-password' });
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.outcome, 'invalid_credentials');
  } finally {
    await close(server);
  }
});

test('failure path: a stalled identity provider returns 504 rather than hanging the request', async () => {
  const slowVerify = () => new Promise((resolve) => setTimeout(() => resolve(true), 50));
  const server = createAuthServer({ provider: createIdentityProvider({ verify: slowVerify, timeoutMs: 10 }) });
  const address = await listen(server);
  try {
    const res = await postLogin(address, { username: 'admin', password: 'x' });
    assert.equal(res.statusCode, 504);
    assert.equal(res.body.outcome, 'timeout');
  } finally {
    await close(server);
  }
});

test('failure path: an identity provider that is down returns 503, not a hang or a crash', async () => {
  const downVerify = () => { throw new Error('connection refused'); };
  const server = createAuthServer({ provider: createIdentityProvider({ verify: downVerify, maxRetries: 1 }) });
  const address = await listen(server);
  try {
    const res = await postLogin(address, { username: 'admin', password: 'x' });
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.outcome, 'service_unavailable');
  } finally {
    await close(server);
  }
});

test('trust: both the granted and the denied real-HTTP login attempts land in the audit log', async () => {
  const server = createAuthServer({ provider: createIdentityProvider({ verify: verifyCredentials }) });
  const address = await listen(server);
  try {
    await postLogin(address, { username: 'admin', password: 'demo-admin-pass' });
    await postLogin(address, { username: 'admin', password: 'wrong-password' });

    const entries = server.auditLog.all();
    assert.equal(entries.length, 2);
    assert.equal(entries[0].granted, true);
    assert.equal(entries[1].granted, false);
  } finally {
    await close(server);
  }
});
