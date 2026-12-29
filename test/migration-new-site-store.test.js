'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createNewSiteStore } = require('../src/migration/newSiteStore');

function page(overrides = {}) {
  return { siteId: 'site-a', pageId: 'home', title: 'Home', body: 'Welcome.', format: 'html', ...overrides };
}

test('happy path: a page is stored and retrievable by siteId and pageId', () => {
  const store = createNewSiteStore();
  const { alreadyMigrated } = store.put(page());

  assert.equal(alreadyMigrated, false);
  assert.equal(store.size(), 1);
  const stored = store.get('site-a', 'home');
  assert.equal(stored.title, 'Home');
  assert.ok(stored.migratedAt);
});

test('happy path: pages from both legacy sites can be stored without colliding', () => {
  const store = createNewSiteStore();
  store.put(page({ siteId: 'site-a', pageId: 'about' }));
  store.put(page({ siteId: 'site-b', pageId: 'about' }));

  assert.equal(store.size(), 2);
  assert.equal(store.get('site-a', 'about').siteId, 'site-a');
  assert.equal(store.get('site-b', 'about').siteId, 'site-b');
});

test('failure path: data loss during migration -- re-migrating the same page after a retry does not duplicate it', () => {
  const store = createNewSiteStore();
  const first = store.put(page());
  const second = store.put(page());

  assert.equal(first.alreadyMigrated, false);
  assert.equal(second.alreadyMigrated, true);
  assert.equal(store.size(), 1); // never grows from re-migrating a page it already has
});

test('happy path: all() lists every migrated page', () => {
  const store = createNewSiteStore();
  store.put(page({ pageId: 'home' }));
  store.put(page({ pageId: 'about' }));

  const all = store.all();
  assert.equal(all.length, 2);
  assert.ok(all.some((p) => p.pageId === 'home'));
  assert.ok(all.some((p) => p.pageId === 'about'));
});
