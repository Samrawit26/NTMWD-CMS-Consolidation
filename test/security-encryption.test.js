'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { generateKey, encrypt, decrypt } = require('../src/security/encryption');
const { encryptAndLog, decryptAndLog } = require('../src/security/auditedEncryption');
const { createAuditLog } = require('../src/consolidation/auditLog');

test('happy path: data encrypted with encrypt() decrypts back to the original', () => {
  const key = generateKey();
  const ciphertext = encrypt('sensitive NTMWD data', key);
  assert.notEqual(ciphertext, 'sensitive NTMWD data');
  assert.equal(decrypt(ciphertext, key), 'sensitive NTMWD data');
});

test('failure path: encryption failure -- a tampered ciphertext is rejected, not silently decrypted', () => {
  const key = generateKey();
  const ciphertext = encrypt('sensitive NTMWD data', key);
  const tampered = Buffer.from(ciphertext, 'base64');
  tampered[tampered.length - 1] ^= 0xff;
  assert.throws(() => decrypt(tampered.toString('base64'), key));
});

test('failure path: security breach -- decrypting with the wrong key is rejected', () => {
  const key = generateKey();
  const wrongKey = generateKey();
  const ciphertext = encrypt('sensitive NTMWD data', key);
  assert.throws(() => decrypt(ciphertext, wrongKey));
});

test('trust: every encrypt and decrypt is captured in the audit log, success and failure alike', () => {
  const auditLog = createAuditLog();
  const key = generateKey();

  const ciphertext = encryptAndLog('sensitive NTMWD data', key, auditLog);
  decryptAndLog(ciphertext, key, auditLog);

  const tampered = Buffer.from(ciphertext, 'base64');
  tampered[tampered.length - 1] ^= 0xff;
  assert.throws(() => decryptAndLog(tampered.toString('base64'), key, auditLog));

  const entries = auditLog.all();
  assert.equal(entries.length, 3);
  assert.equal(entries[0].protocol, 'encrypt');
  assert.equal(entries[0].outcome, 'ok');
  assert.equal(entries[1].protocol, 'decrypt');
  assert.equal(entries[1].outcome, 'ok');
  assert.equal(entries[2].protocol, 'decrypt');
  assert.equal(entries[2].outcome, 'failed');
  for (const entry of entries) {
    assert.ok(entry.recordedAt);
    assert.equal(entry.kind, 'security_protocol_applied');
  }
});
