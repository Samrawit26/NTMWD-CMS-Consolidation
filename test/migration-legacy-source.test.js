'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { fetchLegacyPage } = require('../src/migration/legacySource');

test('happy path: a legacy page is fetched with its content intact', async () => {
  const result = await fetchLegacyPage('site-a', 'home', { delayMs: 1 });

  assert.equal(result.siteId, 'site-a');
  assert.equal(result.pageId, 'home');
  assert.equal(result.format, 'html');
  assert.ok(result.title.includes('home'));
  assert.ok(result.body.length > 0);
  assert.ok(result.fetchedAt);
});

test('happy path: the two legacy sites are distinguishable by siteId', async () => {
  const fromA = await fetchLegacyPage('site-a', 'about', { delayMs: 1 });
  const fromB = await fetchLegacyPage('site-b', 'about', { delayMs: 1 });

  assert.equal(fromA.siteId, 'site-a');
  assert.equal(fromB.siteId, 'site-b');
});

test('failure path: a database connection failure is rejected, not silently empty', async () => {
  await assert.rejects(
    () => fetchLegacyPage('site-a', 'home', { delayMs: 1, fail: true }),
    /refused the connection/,
  );
});
