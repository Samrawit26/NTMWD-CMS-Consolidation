'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createAccessControlServer } = require('../src/access-control/server');

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function request(address, { method = 'GET', path = '/content/1', role } = {}) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (role !== undefined) headers['x-user-role'] = role;
    const req = http.request(
      { host: address.address, port: address.port, path, method, headers },
      (res) => {
        res.resume();
        res.on('end', () => resolve(res));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

test('happy path: an admin can edit content over real HTTP', async () => {
  const server = createAccessControlServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'PUT', role: 'admin' });
    assert.equal(res.statusCode, 200);
  } finally {
    await close(server);
  }
});

test('failure path: an unauthorized viewer is denied with 403 when attempting to edit', async () => {
  const server = createAccessControlServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'PUT', role: 'viewer' });
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('failure path: a request with no role header is denied, not let through', async () => {
  const server = createAccessControlServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'PUT' });
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('trust: both the granted and the denied real-HTTP attempts land in the audit log', async () => {
  const server = createAccessControlServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'GET', role: 'viewer' });
    await request(address, { method: 'PUT', role: 'viewer' });

    const entries = server.auditLog.all();
    assert.equal(entries.length, 2);
    assert.equal(entries[0].granted, true);
    assert.equal(entries[1].granted, false);
  } finally {
    await close(server);
  }
});
