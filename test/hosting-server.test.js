'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createHostingServer } = require('../src/hosting/server');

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
          let parsedBody = {};
          if (raw) {
            try {
              parsedBody = JSON.parse(raw);
            } catch {
              parsedBody = { raw };
            }
          }
          resolve({ statusCode: res.statusCode, body: parsedBody });
        });
      },
    );
    req.on('error', reject);
    req.end(data);
  });
}

test('happy path: an authorized admin reads current uptime', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'GET', path: '/hosting/uptime', headers: { 'X-User-Role': 'admin' } });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.checksRecorded, 0);
    assert.equal(res.body.uptimePercentage, null);
  } finally {
    await close(server);
  }
});

test('happy path: running a check over HTTP updates the reported uptime', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    const checkRes = await request(address, { method: 'POST', path: '/hosting/check', headers: { 'X-User-Role': 'admin' } });
    assert.equal(checkRes.statusCode, 200);
    assert.equal(checkRes.body.up, true);

    const uptimeRes = await request(address, { method: 'GET', path: '/hosting/uptime', headers: { 'X-User-Role': 'admin' } });
    assert.equal(uptimeRes.body.checksRecorded, 1);
    assert.equal(uptimeRes.body.uptimePercentage, 100);
  } finally {
    await close(server);
  }
});

test('failure path: hosting status not accessible to an unauthorized role', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'GET', path: '/hosting/uptime' }); // no X-User-Role header
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('happy path: an admin can open and resolve a security incident over real HTTP', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    const open = await request(address, {
      method: 'POST', path: '/incidents', headers: { 'X-User-Role': 'admin' },
      body: { incidentId: 'inc-http-1', description: 'phishing email reported', severity: 'high' },
    });
    assert.equal(open.statusCode, 200);
    assert.equal(open.body.incidentId, 'inc-http-1');
    assert.equal(open.body.description, undefined); // metadata only, never the decrypted content

    const resolve = await request(address, { method: 'POST', path: '/incidents/inc-http-1/resolve', headers: { 'X-User-Role': 'admin' } });
    assert.equal(resolve.statusCode, 200);
    assert.equal(resolve.body.withinSla, true);

    const get = await request(address, { method: 'GET', path: '/incidents/inc-http-1', headers: { 'X-User-Role': 'admin' } });
    assert.equal(get.statusCode, 200);
    assert.equal(get.body.resolvedAt !== null, true);
  } finally {
    await close(server);
  }
});

test('failure path: opening an incident with a bad request returns 400, not a crash', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST', path: '/incidents', headers: { 'X-User-Role': 'admin' },
      body: { incidentId: 'inc-bad' }, // missing description and severity
    });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.outcome, 'invalid_request');
  } finally {
    await close(server);
  }
});

test('failure path: resolving an unknown incident returns 404', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'POST', path: '/incidents/no-such-incident/resolve', headers: { 'X-User-Role': 'admin' } });
    assert.equal(res.statusCode, 404);
  } finally {
    await close(server);
  }
});

test('failure path: resolving an already-resolved incident returns 409, not a silent success', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    await request(address, {
      method: 'POST', path: '/incidents', headers: { 'X-User-Role': 'admin' },
      body: { incidentId: 'inc-http-2', description: 'malware found', severity: 'medium' },
    });
    await request(address, { method: 'POST', path: '/incidents/inc-http-2/resolve', headers: { 'X-User-Role': 'admin' } });
    const res = await request(address, { method: 'POST', path: '/incidents/inc-http-2/resolve', headers: { 'X-User-Role': 'admin' } });
    assert.equal(res.statusCode, 409);
  } finally {
    await close(server);
  }
});

test('failure path: an unauthorized role cannot open an incident', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST', path: '/incidents', headers: { 'X-User-Role': 'viewer' },
      body: { incidentId: 'inc-http-3', description: 'x', severity: 'high' },
    });
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('trust: hosting logs capture both uptime checks and incident events', async () => {
  const server = createHostingServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'POST', path: '/hosting/check', headers: { 'X-User-Role': 'admin' } });
    await request(address, {
      method: 'POST', path: '/incidents', headers: { 'X-User-Role': 'admin' },
      body: { incidentId: 'inc-http-4', description: 'ddos attempt', severity: 'high' },
    });

    const kinds = server.auditLog.all().map((e) => e.kind);
    assert.ok(kinds.includes('hosting_uptime_check'));
    assert.ok(kinds.includes('security_incident_opened'));
  } finally {
    await close(server);
  }
});
