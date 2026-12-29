'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createUserDataStore } = require('../src/privacy/userDataStore');

test('happy path: stored user data round-trips through encryption correctly', () => {
  const store = createUserDataStore();
  store.put('user-1', 'email', 'person@example.com');

  assert.equal(store.get('user-1', 'email'), 'person@example.com');
});

test('happy path: the raw stored value is ciphertext, not the plaintext it was given', () => {
  const store = createUserDataStore();
  store.put('user-1', 'ssn', '123-45-6789');

  const raw = store.getRawCiphertext('user-1', 'ssn');
  assert.ok(raw);
  assert.notEqual(raw, '123-45-6789');
  assert.doesNotMatch(raw, /123-45-6789/);
});

test('happy path: an unknown field is undefined, not an error', () => {
  const store = createUserDataStore();
  assert.equal(store.get('user-1', 'missing'), undefined);
  assert.equal(store.has('user-1', 'missing'), false);
});

test('failure path: data breach -- a tampered record is rejected on read, not returned as corrupted plaintext', () => {
  const store = createUserDataStore();
  store.put('user-1', 'email', 'person@example.com');

  const raw = Buffer.from(store.getRawCiphertext('user-1', 'email'), 'base64');
  raw[raw.length - 1] ^= 0xff; // flip a byte, simulating tampered/corrupted storage
  store.putRaw('user-1', 'email', raw.toString('base64'));

  assert.throws(() => store.get('user-1', 'email'));
});
