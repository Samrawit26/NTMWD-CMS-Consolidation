'use strict';

const { createUserDataStore } = require('./userDataStore');
const { createConsentManager } = require('./consentManager');
const { encrypt, decrypt } = require('../security/encryption');

// A small, honest checklist of privacy controls this build actually has
// and can verify for itself -- not a claim of a full, formal privacy
// impact assessment (that is a compliance/legal process, most of it
// unrelated to code). Mirrors STORY-003's securityAudit.js, which makes
// the same kind of honesty distinction for its own NIST-adjacent checklist.
function buildChecks() {
  return [
    {
      name: 'user_data_encrypted_at_rest',
      run: () => {
        const store = createUserDataStore();
        store.put('canary-user', 'field', 'sensitive-value');
        const raw = store.getRawCiphertext('canary-user', 'field');
        return raw !== 'sensitive-value' && store.get('canary-user', 'field') === 'sensitive-value';
      },
      detail: 'userDataStore.js stores every value as ciphertext and still returns the original plaintext on a correct read.',
    },
    {
      name: 'tamper_detection_enforced',
      run: () => {
        const { generateKey } = require('../security/encryption');
        const key = generateKey();
        const ciphertext = encrypt('pia-canary', key);
        const tampered = Buffer.from(ciphertext, 'base64');
        tampered[tampered.length - 1] ^= 0xff;
        try {
          decrypt(tampered.toString('base64'), key);
          return false;
        } catch {
          return true;
        }
      },
      detail: 'A tampered record is rejected on decrypt rather than silently accepted, the same guarantee STORY-003 verifies for encryption generally.',
    },
    {
      name: 'consent_logging_wired',
      run: () => {
        const entries = [];
        const auditLog = { record: (e) => entries.push(e) };
        const manager = createConsentManager({ auditLog });
        manager.recordConsent({ userId: 'canary-user', formId: 'canary-form', granted: true });
        return entries.length === 1 && entries[0].outcome === 'logged';
      },
      detail: 'consentManager.js writes a consent event to the audit log when a consent form is presented and answered.',
    },
  ];
}

// Runs every check and records the outcome -- including failures, so a
// genuinely non-compliant check shows up rather than being hidden. Each
// call is one assessment; "conducted regularly" is a property of how
// often this is called, not of this function itself (see
// privacyImpactScheduler.js for the recurring-cadence piece).
function runPrivacyImpactAssessment(auditLog, checks = buildChecks()) {
  const results = checks.map((check) => {
    let passed;
    try {
      passed = Boolean(check.run());
    } catch {
      passed = false;
    }
    auditLog.record({
      kind: 'privacy_impact_check',
      check: check.name,
      passed,
      detail: check.detail,
    });
    return { name: check.name, passed, detail: check.detail };
  });

  const allPassed = results.every((r) => r.passed);
  auditLog.record({ kind: 'privacy_impact_assessment_run', allPassed, checkCount: results.length });
  return { allPassed, results };
}

module.exports = { buildChecks, runPrivacyImpactAssessment };
