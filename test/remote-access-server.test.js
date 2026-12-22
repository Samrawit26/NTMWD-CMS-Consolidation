'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const net = require('node:net');
const { createRemoteAccessServer } = require('../src/remote-access/server');

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function request(address, { role, forwardedFor } = {}) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (role !== undefined) headers['x-user-role'] = role;
    if (forwardedFor !== undefined) headers['x-forwarded-for'] = forwardedFor;
    const req = http.request(
      { host: address.address, port: address.port, path: '/manage/status', method: 'GET', headers },
      (res) => {
        res.resume();
        res.on('end', () => resolve(res));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

test('happy path: an admin reaches remote management over real HTTP', async () => {
  const server = createRemoteAccessServer();
  const address = await listen(server);
  try {
    const res = await request(address, { role: 'admin' });
    assert.equal(res.statusCode, 200);
  } finally {
    await close(server);
  }
});

test('happy path: the gate is role-based, not location-based -- an admin from an arbitrary remote origin still gets in', async () => {
  const server = createRemoteAccessServer();
  const address = await listen(server);
  try {
    const res = await request(address, { role: 'admin', forwardedFor: '203.0.113.42' });
    assert.equal(res.statusCode, 200);

    const [entry] = server.auditLog.all();
    assert.equal(entry.origin, '203.0.113.42');
  } finally {
    await close(server);
  }
});

test('failure path: an unauthorized remote access attempt is blocked, not let through', async () => {
  const server = createRemoteAccessServer();
  const address = await listen(server);
  try {
    const res = await request(address, { role: 'viewer' });
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('failure path: a request with no role header is denied, not defaulted to access', async () => {
  const server = createRemoteAccessServer();
  const address = await listen(server);
  try {
    const res = await request(address);
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('failure path: a malformed connection is handled and logged, not left to crash the server', async () => {
  const server = createRemoteAccessServer();
  const address = await listen(server);
  try {
    await new Promise((resolve, reject) => {
      const socket = net.createConnection(address.port, address.address, () => {
        socket.write('NOT A VALID HTTP REQUEST LINE\r\n\r\n');
      });
      socket.on('data', () => {
        socket.end();
        resolve();
      });
      socket.on('error', resolve);
      socket.setTimeout(2000, () => {
        socket.destroy();
        reject(new Error('server did not respond to the malformed connection'));
      });
    });

    // The server must still be alive and serving well-formed requests.
    const res = await request(address, { role: 'admin' });
    assert.equal(res.statusCode, 200);

    const entries = server.auditLog.all();
    assert.ok(entries.some((e) => e.outcome === 'connection_failed'));
  } finally {
    await close(server);
  }
});

test('trust: granted, denied, and failed remote-access attempts all land in the audit log', async () => {
  const server = createRemoteAccessServer();
  const address = await listen(server);
  try {
    await request(address, { role: 'admin' });
    await request(address, { role: 'viewer' });

    const entries = server.auditLog.all();
    assert.equal(entries.length, 2);
    assert.equal(entries[0].granted, true);
    assert.equal(entries[1].granted, false);
    for (const entry of entries) {
      assert.ok(entry.recordedAt, 'each attempt must carry a timestamp');
      assert.equal(entry.action, 'remote_manage');
    }
  } finally {
    await close(server);
  }
});
