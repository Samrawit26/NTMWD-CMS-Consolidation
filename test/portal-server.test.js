'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createPortalServer } = require('../src/portal/server');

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

test('happy path: an authorized employee sees the portal is available', async () => {
  const server = createPortalServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'GET', path: '/portal/status', headers: { 'X-User-Role': 'employee' } });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.available, true);
  } finally {
    await close(server);
  }
});

test('failure path: portal not accessible to an unauthorized role', async () => {
  const server = createPortalServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'GET', path: '/portal/status' }); // no X-User-Role header
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('happy path: a document uploaded by an employee is accessible to an authorized employee over real HTTP', async () => {
  const server = createPortalServer();
  const address = await listen(server);
  try {
    const upload = await request(address, {
      method: 'POST', path: '/documents', headers: { 'X-User-Role': 'employee' },
      body: { docId: 'all-hands-notes', content: 'Q1 all-hands summary' },
    });
    assert.equal(upload.statusCode, 200);
    assert.equal(upload.body.uploaded, true);

    const read = await request(address, { method: 'GET', path: '/documents/all-hands-notes', headers: { 'X-User-Role': 'employee' } });
    assert.equal(read.statusCode, 200);
    assert.equal(read.body.content, 'Q1 all-hands summary');
  } finally {
    await close(server);
  }
});

test('failure path: document upload failures -- a malformed upload request returns 400, not a crash', async () => {
  const server = createPortalServer();
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'POST', path: '/documents', headers: { 'X-User-Role': 'employee' }, body: { docId: 'doc-1' } });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.outcome, 'invalid_request');
  } finally {
    await close(server);
  }
});

test('failure path: an unauthorized role cannot read an uploaded document', async () => {
  const server = createPortalServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'POST', path: '/documents', headers: { 'X-User-Role': 'employee' }, body: { docId: 'doc-1', content: 'x' } });

    const res = await request(address, { method: 'GET', path: '/documents/doc-1', headers: { 'X-User-Role': 'viewer' } });
    assert.equal(res.statusCode, 403);
  } finally {
    await close(server);
  }
});

test('trust: portal usage analytics are collected for every authorized access', async () => {
  const server = createPortalServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'GET', path: '/portal/status', headers: { 'X-User-Role': 'employee' } });
    await request(address, { method: 'POST', path: '/documents', headers: { 'X-User-Role': 'employee' }, body: { docId: 'doc-1', content: 'x' } });
    await request(address, { method: 'GET', path: '/documents/doc-1', headers: { 'X-User-Role': 'employee' } });

    const entries = server.auditLog.all();
    const usageEntries = entries.filter((e) => e.operation === 'portal_usage');
    assert.equal(usageEntries.filter((e) => e.eventType === 'portal_view').length, 1);
    assert.equal(usageEntries.filter((e) => e.eventType === 'document_upload').length, 1);
    assert.equal(usageEntries.filter((e) => e.eventType === 'document_view').length, 1);
    for (const entry of usageEntries) assert.equal(entry.outcome, 'collected');
  } finally {
    await close(server);
  }
});
