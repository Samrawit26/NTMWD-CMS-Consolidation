'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSharePointClient } = require('../src/portal/sharePointClient');

test('happy path: the portal is available', async () => {
  const client = createSharePointClient();
  const result = await client.checkAvailability({ delayMs: 1 });
  assert.equal(result.available, true);
  assert.ok(result.checkedAt);
});

test('happy path: an uploaded document can be retrieved with its content intact', async () => {
  const client = createSharePointClient();
  const upload = await client.uploadDocument('doc-1', 'policy content', { delayMs: 1 });
  assert.equal(upload.docId, 'doc-1');

  const result = await client.getDocument('doc-1', { delayMs: 1 });
  assert.equal(result.content, 'policy content');
});

test('failure path: portal not accessible -- an unavailable site is rejected, not silently empty', async () => {
  const client = createSharePointClient();
  await assert.rejects(() => client.checkAvailability({ delayMs: 1, fail: true }), /not reachable/);
});

test('failure path: document upload failures -- a rejected upload is reported clearly', async () => {
  const client = createSharePointClient();
  await assert.rejects(
    () => client.uploadDocument('doc-1', 'content', { delayMs: 1, fail: true }),
    /rejected the upload/,
  );
});

test('failure path: retrieving a document that was never uploaded is rejected, not undefined content', async () => {
  const client = createSharePointClient();
  await assert.rejects(() => client.getDocument('missing-doc', { delayMs: 1 }), /was not found/);
});
