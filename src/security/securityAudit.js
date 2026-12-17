'use strict';

const { ALGORITHM, KEY_LENGTH_BYTES } = require('./encryption');
const { authorize } = require('../access-control/authorize');
const { ACTIONS } = require('../access-control/roles');

// A small, honest automated checklist, NOT a claim of full NIST SP 800-53
// compliance (that baseline has ~300 controls, most unrelated to code).
// Each check covers one thing this build actually controls and can verify
// for itself. See docs/stories/STORY-003.md "A decision worth recording".
function buildChecks() {
  return [
    {
      name: 'approved_encryption_algorithm',
      run: () => ALGORITHM === 'aes-256-gcm' && KEY_LENGTH_BYTES === 32,
      detail: 'Encryption uses AES-256-GCM, a FIPS-140-2-approved algorithm and key length.',
    },
    {
      name: 'tamper_detection_enforced',
      run: () => {
        const { generateKey, encrypt, decrypt } = require('./encryption');
        const key = generateKey();
        const ciphertext = encrypt('audit-canary', key);
        const tampered = Buffer.from(ciphertext, 'base64');
        tampered[tampered.length - 1] ^= 0xff; // flip a byte in the ciphertext
        try {
          decrypt(tampered.toString('base64'), key);
          return false; // tampering went undetected -- audit must fail this
        } catch {
          return true; // tampering was correctly rejected
        }
      },
      detail: 'A tampered ciphertext is rejected on decrypt rather than silently accepted.',
    },
    {
      name: 'access_control_enforced',
      run: () => authorize('viewer', ACTIONS.EDIT_CONTENT) === false && authorize('admin', ACTIONS.EDIT_CONTENT) === true,
      detail: "STORY-002's role-based access control still denies an unauthorized edit and allows an authorized one.",
    },
  ];
}

// Runs every check and records the outcome. Every run, and every
// individual check within it, is written to the audit log -- including
// failures, so a genuinely non-compliant check shows up rather than being
// hidden.
function runSecurityAudit(auditLog, checks = buildChecks()) {
  const results = checks.map((check) => {
    let passed;
    try {
      passed = Boolean(check.run());
    } catch {
      passed = false;
    }
    auditLog.record({
      kind: 'security_audit_check',
      check: check.name,
      passed,
      detail: check.detail,
    });
    return { name: check.name, passed, detail: check.detail };
  });

  const allPassed = results.every((r) => r.passed);
  auditLog.record({ kind: 'security_audit_run', allPassed, checkCount: results.length });
  return { allPassed, results };
}

module.exports = { buildChecks, runSecurityAudit };
