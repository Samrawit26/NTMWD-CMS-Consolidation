'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createMigrationServer } = require('../src/migration/server');
const { createMigrator } = require('../src/migration/migrate');
const { createNewSiteStore } = require('../src/migration/newSiteStore');

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function request(address, { method, path, body }) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        host: address.address,
        port: address.port,
        path,
        method,
        headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {},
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

test('happy path: a legacy page is migrated into the new site over real HTTP', async () => {
  const server = createMigrationServer();
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST',
      path: '/migrate',
      body: { siteId: 'site-a', pageId: 'home', userId: 'user-1' },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.siteId, 'site-a');
    assert.equal(res.body.alreadyMigrated, false);
    assert.equal(server.store.size(), 1);
  } finally {
    await close(server);
  }
});

test('failure path: a malformed request without required fields returns 400, not a crash', async () => {
  const server = createMigrationServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'POST', path: '/migrate', body: { siteId: 'site-a' } });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.outcome, 'invalid_request');
  } finally {
    await close(server);
  }
});

test('failure path: an invalid content format returns 400 with a clear error message', async () => {
  const store = createNewSiteStore();
  const fetchPage = () => Promise.resolve({ siteId: 'site-a', pageId: 'home', title: 'Home', body: 'x', format: 'binary' });
  const migrator = createMigrator({ store, fetchPage });
  const server = createMigrationServer({ store, migrator });
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST',
      path: '/migrate',
      body: { siteId: 'site-a', pageId: 'home', userId: 'user-1' },
    });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.outcome, 'invalid_format');
  } finally {
    await close(server);
  }
});

test('failure path: a stalled legacy database returns 504 rather than hanging the request', async () => {
  const store = createNewSiteStore();
  const fetchPage = () => new Promise((resolve) => setTimeout(() => resolve({}), 50));
  const migrator = createMigrator({ store, fetchPage, timeoutMs: 10 });
  const server = createMigrationServer({ store, migrator });
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST',
      path: '/migrate',
      body: { siteId: 'site-a', pageId: 'home', userId: 'user-1' },
    });
    assert.equal(res.statusCode, 504);
    assert.equal(res.body.outcome, 'timeout');
  } finally {
    await close(server);
  }
});

test('failure path: a legacy database connection failure returns 503, not a hang or a crash', async () => {
  const store = createNewSiteStore();
  const fetchPage = () => Promise.reject(new Error('connection refused'));
  const migrator = createMigrator({ store, fetchPage, maxRetries: 1 });
  const server = createMigrationServer({ store, migrator });
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST',
      path: '/migrate',
      body: { siteId: 'site-a', pageId: 'home', userId: 'user-1' },
    });
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.outcome, 'service_unavailable');
  } finally {
    await close(server);
  }
});

test('trust: a migration over real HTTP lands in the audit log with a timestamp and the user ID', async () => {
  const server = createMigrationServer();
  const address = await listen(server);
  try {
    await request(address, {
      method: 'POST',
      path: '/migrate',
      body: { siteId: 'site-a', pageId: 'home', userId: 'user-7' },
    });

    const entries = server.auditLog.all();
    const entry = entries.find((e) => e.operation === 'content_migrate');
    assert.ok(entry, 'expected a content_migrate audit entry');
    assert.equal(entry.userId, 'user-7');
    assert.ok(entry.recordedAt);
  } finally {
    await close(server);
  }
});
