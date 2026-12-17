'use strict';

const { encrypt, decrypt } = require('./encryption');

// Wraps encrypt()/decrypt() so every application of the security protocol
// is written to the audit log, including a failed decrypt (tampering
// detected) -- "ensure audit logs capture all security protocol
// applications" covers failures, not just successes.
function encryptAndLog(plaintext, key, auditLog, context = {}) {
  const ciphertext = encrypt(plaintext, key);
  auditLog.record({ kind: 'security_protocol_applied', protocol: 'encrypt', outcome: 'ok', ...context });
  return ciphertext;
}

function decryptAndLog(ciphertext, key, auditLog, context = {}) {
  try {
    const plaintext = decrypt(ciphertext, key);
    auditLog.record({ kind: 'security_protocol_applied', protocol: 'decrypt', outcome: 'ok', ...context });
    return plaintext;
  } catch (err) {
    auditLog.record({
      kind: 'security_protocol_applied',
      protocol: 'decrypt',
      outcome: 'failed',
      reason: err.message,
      ...context,
    });
    throw err;
  }
}

module.exports = { encryptAndLog, decryptAndLog };
