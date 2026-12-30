'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createDocumentStore, PortalTimeoutError, PortalUnavailableError } = require('../src/portal/documentStore');
const { createSharePointClient } = require('../src/portal/sharePointClient');
const { generateKey } = require('../src/security/encryption');

test('happy path: an uploaded document round-trips through encryption correctly', async () => {
  const client = createSharePointClient();
  const store = createDocumentStore({ client });

  await store.uploadDocument('doc-1', 'internal memo content');
  const result = await store.getDocument('doc-1');

  assert.equal(result.content, 'internal memo content');
});

test('happy path: SharePoint itself only ever sees ciphertext, not the plaintext document', async () => {
  const client = createSharePointClient();
  const key = generateKey();
  const store = createDocumentStore({ client, key });

  await store.uploadDocument('doc-1', 'sensitive internal memo');

  const raw = await client.getDocument('doc-1'); // bypassing documentStore's decrypt on purpose
  assert.notEqual(raw.content, 'sensitive internal memo');
  assert.doesNotMatch(raw.content, /sensitive internal memo/);
});

test('failure path: portal not accessible -- a stalled SharePoint call times out rather than hanging the request', async () => {
  const client = {
    uploadDocument: () => new Promise(() => {}),
    getDocument: () => new Promise(() => {}),
    checkAvailability: () => new Promise((resolve) => setTimeout(resolve, 50)),
  };
  const store = createDocumentStore({ client, timeoutMs: 10 });

  await assert.rejects(() => store.checkAvailability(), PortalTimeoutError);
});

test('failure path: document upload failures -- a SharePoint that is down fails clearly after capped retries, never an unbounded wait', async () => {
  let calls = 0;
  const client = {
    uploadDocument: () => {
      calls += 1;
      return Promise.reject(new Error('connection refused'));
    },
    getDocument: () => Promise.reject(new Error('n/a')),
    checkAvailability: () => Promise.reject(new Error('n/a')),
  };
  const store = createDocumentStore({ client, maxRetries: 2 });

  await assert.rejects(() => store.uploadDocument('doc-1', 'content'), PortalUnavailableError);
  assert.equal(calls, 3); // 1 attempt + 2 capped retries, never unbounded
});
