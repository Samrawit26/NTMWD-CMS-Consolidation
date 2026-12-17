'use strict';

const crypto = require('node:crypto');

// AES-256-GCM: a FIPS-140-2-*approved* algorithm. This is NOT a claim that
// the underlying module (Node's built-in OpenSSL binding) is itself
// CMVP-certified -- that certification is a property of a specific
// validated build of a crypto library, not of this code. See
// docs/stories/STORY-003.md "A decision worth recording".
const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH_BYTES = 32; // 256 bits
const IV_LENGTH_BYTES = 12; // recommended for GCM

// There is no real key management system (KMS/HSM) available in this
// environment, so this generates an in-memory key -- a stand-in documented
// as a limitation, not a real key-custody solution.
function generateKey() {
  return crypto.randomBytes(KEY_LENGTH_BYTES);
}

// Encrypts `plaintext` (a string or Buffer) under `key` (a 32-byte Buffer).
// Returns a single base64 string carrying the IV, the auth tag, and the
// ciphertext, so decrypt() needs only this one value and the key.
function encrypt(plaintext, key) {
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH_BYTES) {
    throw new Error(`key must be a ${KEY_LENGTH_BYTES}-byte Buffer for AES-256`);
  }
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const ciphertext = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, ciphertext]).toString('base64');
}

// Decrypts a value produced by encrypt(). Throws if the auth tag doesn't
// verify -- i.e. if the ciphertext was tampered with -- rather than
// returning corrupted plaintext (the "encryption failure" / "security
// breach" failure path).
function decrypt(encoded, key) {
  if (!Buffer.isBuffer(key) || key.length !== KEY_LENGTH_BYTES) {
    throw new Error(`key must be a ${KEY_LENGTH_BYTES}-byte Buffer for AES-256`);
  }
  const raw = Buffer.from(encoded, 'base64');
  const iv = raw.subarray(0, IV_LENGTH_BYTES);
  const authTag = raw.subarray(IV_LENGTH_BYTES, IV_LENGTH_BYTES + 16);
  const ciphertext = raw.subarray(IV_LENGTH_BYTES + 16);

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString('utf8');
}

module.exports = { ALGORITHM, KEY_LENGTH_BYTES, generateKey, encrypt, decrypt };
