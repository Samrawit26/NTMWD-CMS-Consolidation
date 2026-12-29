'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createMigrator, MigrationTimeoutError, MigrationUnavailableError } = require('../src/migration/migrate');
const { createNewSiteStore } = require('../src/migration/newSiteStore');
const { ContentFormatError } = require('../src/migration/contentValidator');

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

function goodPage(siteId, pageId) {
  return Promise.resolve({ siteId, pageId, title: `Page ${pageId}`, body: 'content', format: 'html' });
}

test('happy path: a legacy page is fetched, validated, and migrated into the new site', async () => {
  const store = createNewSiteStore();
  const auditLog = createMemoryAuditLog();
  const migrator = createMigrator({ store, fetchPage: goodPage, auditLog });

  const result = await migrator.migratePage({ siteId: 'site-a', pageId: 'home', userId: 'user-1' });

  assert.equal(result.alreadyMigrated, false);
  assert.equal(store.size(), 1);
  assert.equal(store.get('site-a', 'home').title, 'Page home');
});

test('failure path: invalid content format is rejected with a clear error, not migrated', async () => {
  const store = createNewSiteStore();
  const auditLog = createMemoryAuditLog();
  const fetchPage = () => Promise.resolve({ siteId: 'site-a', pageId: 'home', title: 'Home', body: 'x', format: 'binary' });
  const migrator = createMigrator({ store, fetchPage, auditLog });

  await assert.rejects(
    () => migrator.migratePage({ siteId: 'site-a', pageId: 'home', userId: 'user-1' }),
    ContentFormatError,
  );
  assert.equal(store.size(), 0);

  const entry = auditLog.all().find((e) => e.outcome === 'invalid_format');
  assert.ok(entry, 'expected an invalid_format audit entry');
});

test('failure path: a stalled legacy database times out rather than hanging the migration', async () => {
  const store = createNewSiteStore();
  const auditLog = createMemoryAuditLog();
  const fetchPage = () => new Promise((resolve) => setTimeout(() => resolve({}), 50));
  const migrator = createMigrator({ store, fetchPage, timeoutMs: 10, auditLog });

  await assert.rejects(
    () => migrator.migratePage({ siteId: 'site-a', pageId: 'home', userId: 'user-1' }),
    MigrationTimeoutError,
  );
  assert.equal(store.size(), 0);

  const entry = auditLog.all().find((e) => e.outcome === 'timeout');
  assert.ok(entry, 'expected a timeout audit entry');
});

test('failure path: a legacy database connection failure fails clearly after capped retries, never an unbounded wait', async () => {
  const store = createNewSiteStore();
  const auditLog = createMemoryAuditLog();
  let calls = 0;
  const fetchPage = () => {
    calls += 1;
    return Promise.reject(new Error('connection refused'));
  };
  const migrator = createMigrator({ store, fetchPage, maxRetries: 2, auditLog });

  await assert.rejects(
    () => migrator.migratePage({ siteId: 'site-a', pageId: 'home', userId: 'user-1' }),
    MigrationUnavailableError,
  );
  assert.equal(calls, 3); // 1 attempt + 2 capped retries, never unbounded
  assert.equal(store.size(), 0);

  const entry = auditLog.all().find((e) => e.outcome === 'service_unavailable');
  assert.ok(entry, 'expected a service_unavailable audit entry');
});

test('failure path: data loss during migration -- a retried migration for the same page does not duplicate or lose it', async () => {
  const store = createNewSiteStore();
  const migrator = createMigrator({ store, fetchPage: goodPage });

  const first = await migrator.migratePage({ siteId: 'site-a', pageId: 'home', userId: 'user-1' });
  const second = await migrator.migratePage({ siteId: 'site-a', pageId: 'home', userId: 'user-1' });

  assert.equal(first.alreadyMigrated, false);
  assert.equal(second.alreadyMigrated, true);
  assert.equal(store.size(), 1); // still just one copy of the page
});

test('trust: every migration attempt is logged with a timestamp and the user ID, success or failure alike', async () => {
  const store = createNewSiteStore();
  const auditLog = createMemoryAuditLog();
  const migrator = createMigrator({ store, fetchPage: goodPage, auditLog });

  await migrator.migratePage({ siteId: 'site-a', pageId: 'home', userId: 'user-42' });

  const failing = createMigrator({
    store,
    fetchPage: () => Promise.resolve({ siteId: 'site-a', pageId: 'bad', format: 'binary', title: 'x', body: 'x' }),
    auditLog,
  });
  await assert.rejects(() => failing.migratePage({ siteId: 'site-a', pageId: 'bad', userId: 'user-42' }));

  const entries = auditLog.all();
  assert.ok(entries.length >= 2);
  for (const entry of entries) {
    assert.ok(entry.recordedAt);
    assert.equal(entry.userId, 'user-42');
  }
});
