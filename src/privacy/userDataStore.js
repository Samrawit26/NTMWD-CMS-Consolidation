'use strict';

const { generateKey, encrypt, decrypt } = require('../security/encryption');

// Acceptance criterion 1 (user data is encrypted when stored): a store
// whose every value is encrypted at rest under STORY-003's AES-256-GCM
// module, reused here rather than a second encryption implementation.
function createUserDataStore({ key = generateKey() } = {}) {
  const store = new Map();

  function keyFor(userId, field) {
    return `${userId}::${field}`;
  }

  function put(userId, field, plaintext) {
    store.set(keyFor(userId, field), encrypt(plaintext, key));
  }

  // Decrypting a record that was corrupted or tampered with throws rather
  // than returning corrupted plaintext -- the "data breach"/"encryption
  // failure" failure path -- the same guarantee encryption.js's decrypt()
  // already provides via its auth-tag check.
  function get(userId, field) {
    const ciphertext = store.get(keyFor(userId, field));
    if (ciphertext === undefined) return undefined;
    return decrypt(ciphertext, key);
  }

  function has(userId, field) {
    return store.has(keyFor(userId, field));
  }

  // Exposed only so a test can prove the stored value is actually
  // ciphertext, not the plaintext it was given.
  function getRawCiphertext(userId, field) {
    return store.get(keyFor(userId, field));
  }

  // Exposed only so a test can simulate a record corrupted or tampered
  // with at rest (bypassing encrypt(), which put() always applies) and
  // confirm get() rejects it rather than returning corrupted plaintext.
  function putRaw(userId, field, ciphertext) {
    store.set(keyFor(userId, field), ciphertext);
  }

  return { put, get, has, getRawCiphertext, putRaw };
}

module.exports = { createUserDataStore };
