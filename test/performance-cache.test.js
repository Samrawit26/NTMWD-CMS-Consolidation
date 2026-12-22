'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createCache } = require('../src/performance/cache');
const { createCachedFetcher, BackendTimeoutError, BackendUnavailableError } = require('../src/performance/cachedFetch');
const { createAuditedCache } = require('../src/performance/auditedCache');

function createMemoryAuditLog() {
  const entries = [];
  return {
    record(event) {
      entries.push({ ...event, recordedAt: new Date().toISOString() });
    },
    all() {
      return entries.slice();
    },
  };
}

test('happy path: a repeated request for the same resource is served from cache without recomputing it', async () => {
  const cache = createCache();
  const backend = {
    calls: 0,
    fetchFromBackend(key) {
      backend.calls += 1;
      return Promise.resolve({ key, value: `content-for-${key}` });
    },
  };
  const fetcher = createCachedFetcher({ cache, backend });

  const first = await fetcher.fetch('home-page');
  const second = await fetcher.fetch('home-page');

  assert.equal(first.servedFrom, 'backend');
  assert.equal(second.servedFrom, 'cache');
  assert.equal(second.value, first.value);
  assert.equal(backend.calls, 1); // the backend is not recomputed on the second call
});

test('happy path: a cached response is measurably faster than the backend it is standing in for', async () => {
  const cache = createCache();
  const backend = { fetchFromBackend: (key) => new Promise((resolve) => setTimeout(() => resolve({ key, value: key }), 40)) };
  const fetcher = createCachedFetcher({ cache, backend });

  const first = await fetcher.fetch('slow-page');
  const second = await fetcher.fetch('slow-page');

  assert.ok(first.elapsedMs >= 40, `expected the first (backend) call to take at least 40ms, got ${first.elapsedMs}`);
  assert.ok(second.elapsedMs < first.elapsedMs, 'expected the cached call to be faster than the backend call');
});

test('happy path: a cached response is at least 20% faster than the backend it is standing in for', async () => {
  const cache = createCache();
  const backend = { fetchFromBackend: (key) => new Promise((resolve) => setTimeout(() => resolve({ key, value: key }), 50)) };
  const fetcher = createCachedFetcher({ cache, backend });

  const first = await fetcher.fetch('speed-page');
  const second = await fetcher.fetch('speed-page');

  const improvementPct = ((first.elapsedMs - second.elapsedMs) / first.elapsedMs) * 100;
  assert.ok(improvementPct >= 20, `expected at least a 20% speed improvement, got ${improvementPct.toFixed(1)}%`);
});

test('failure path: an expired cache entry is treated as a miss, not served stale', async () => {
  const cache = createCache({ ttlMs: 10 });
  cache.set('k', 'v1');
  assert.equal(cache.get('k'), 'v1');
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(cache.get('k'), undefined);
  assert.equal(cache.stats().misses, 1);
});

test('failure path: a stalled backend times out rather than hanging the request', async () => {
  const cache = createCache();
  const backend = { fetchFromBackend: () => new Promise((resolve) => setTimeout(resolve, 50)) };
  const fetcher = createCachedFetcher({ cache, backend, timeoutMs: 10 });

  await assert.rejects(() => fetcher.fetch('slow-key'), BackendTimeoutError);
});

test('failure path: a backend that is down returns a clear failure after capped retries, never an unbounded wait', async () => {
  const cache = createCache();
  let calls = 0;
  const backend = {
    fetchFromBackend() {
      calls += 1;
      return Promise.reject(new Error('connection refused'));
    },
  };
  const fetcher = createCachedFetcher({ cache, backend, maxRetries: 2 });

  await assert.rejects(() => fetcher.fetch('down-key'), BackendUnavailableError);
  assert.equal(calls, 3); // 1 attempt + 2 capped retries, never unbounded
});

test('trust: every cache get and set is logged, hit and miss alike', async () => {
  const auditLog = createMemoryAuditLog();
  const cache = createAuditedCache(createCache(), auditLog);
  const backend = { fetchFromBackend: (key) => Promise.resolve({ key, value: key }) };
  const fetcher = createCachedFetcher({ cache, backend });

  await fetcher.fetch('page'); // miss, then stored
  await fetcher.fetch('page'); // hit

  const entries = auditLog.all();
  assert.equal(entries.filter((e) => e.operation === 'cache_get' && e.outcome === 'miss').length, 1);
  assert.equal(entries.filter((e) => e.operation === 'cache_set').length, 1);
  assert.equal(entries.filter((e) => e.operation === 'cache_get' && e.outcome === 'hit').length, 1);
  for (const entry of entries) assert.ok(entry.recordedAt);
});

test('trust: a performance metric is logged for the request before the enhancement (backend) and the one after it (cache)', async () => {
  const auditLog = createMemoryAuditLog();
  const cache = createCache();
  const backend = { fetchFromBackend: (key) => Promise.resolve({ key, value: key }) };
  const fetcher = createCachedFetcher({ cache, backend, auditLog });

  await fetcher.fetch('metric-page'); // before the cache has anything stored
  await fetcher.fetch('metric-page'); // after it does

  const metrics = auditLog.all().filter((e) => e.operation === 'performance_metric');
  assert.equal(metrics.length, 2);
  assert.equal(metrics[0].servedFrom, 'backend');
  assert.equal(metrics[1].servedFrom, 'cache');
  for (const metric of metrics) {
    assert.equal(typeof metric.elapsedMs, 'number');
    assert.ok(metric.recordedAt);
  }
});
