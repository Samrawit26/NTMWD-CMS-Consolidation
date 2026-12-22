'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createPerformanceServer } = require('../src/performance/server');
const { createCachedFetcher } = require('../src/performance/cachedFetch');
const { createAuditedCache } = require('../src/performance/auditedCache');
const { createCache } = require('../src/performance/cache');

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

test('happy path: a resource is served from the backend, then from cache, over real HTTP', async () => {
  const server = createPerformanceServer();
  const address = await listen(server);
  try {
    const first = await request(address, { method: 'GET', path: '/resource/home-page' });
    const second = await request(address, { method: 'GET', path: '/resource/home-page' });
    assert.equal(first.statusCode, 200);
    assert.equal(first.body.servedFrom, 'backend');
    assert.equal(second.statusCode, 200);
    assert.equal(second.body.servedFrom, 'cache');
  } finally {
    await close(server);
  }
});

test('happy path: an image is optimized over real HTTP', async () => {
  const server = createPerformanceServer();
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST',
      path: '/images/optimize',
      body: { width: 10, height: 10, pixels: new Array(300).fill(1), scale: 0.5 },
    });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.width, 5);
    assert.ok(res.body.savedBytes > 0);
  } finally {
    await close(server);
  }
});

test('failure path: a malformed image request returns 400, not a crash', async () => {
  const server = createPerformanceServer();
  const address = await listen(server);
  try {
    const res = await request(address, {
      method: 'POST',
      path: '/images/optimize',
      body: { width: 10, height: 10, pixels: [1, 2, 3] },
    });
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.outcome, 'invalid_image');
  } finally {
    await close(server);
  }
});

test('failure path: a stalled backend returns 504 rather than hanging the request', async () => {
  const fetcher = createCachedFetcher({
    cache: createAuditedCache(createCache()),
    backend: { fetchFromBackend: () => new Promise((resolve) => setTimeout(resolve, 50)) },
    timeoutMs: 10,
  });
  const server = createPerformanceServer({ fetcher });
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'GET', path: '/resource/slow-page' });
    assert.equal(res.statusCode, 504);
    assert.equal(res.body.outcome, 'timeout');
  } finally {
    await close(server);
  }
});

test('failure path: a backend that is down returns 503, not a hang or a crash', async () => {
  const fetcher = createCachedFetcher({
    cache: createAuditedCache(createCache()),
    backend: { fetchFromBackend: () => Promise.reject(new Error('connection refused')) },
    maxRetries: 1,
  });
  const server = createPerformanceServer({ fetcher });
  const address = await listen(server);
  try {
    const res = await request(address, { method: 'GET', path: '/resource/down-page' });
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.outcome, 'service_unavailable');
  } finally {
    await close(server);
  }
});

test('trust: both the resource fetch and the image optimization land in the audit log', async () => {
  const server = createPerformanceServer();
  const address = await listen(server);
  try {
    await request(address, { method: 'GET', path: '/resource/home-page' });
    await request(address, {
      method: 'POST',
      path: '/images/optimize',
      body: { width: 4, height: 4, pixels: new Array(48).fill(1), scale: 0.5 },
    });

    const entries = server.auditLog.all();
    assert.ok(entries.some((e) => e.operation === 'cache_set'));
    assert.ok(entries.some((e) => e.operation === 'image_optimize' && e.outcome === 'success'));
    for (const entry of entries) assert.ok(entry.recordedAt);
  } finally {
    await close(server);
  }
});
