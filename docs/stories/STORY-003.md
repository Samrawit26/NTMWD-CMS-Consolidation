# STORY-003 · Implement Basic Security Compliance

**As a** security officer, **I want** the system to comply with basic security requirements,
**so that** data integrity is maintained.

## Done means

- Given the CMS, when security protocols are applied, then data is encrypted as per FIPS 140-2.
- Given a security audit, when conducted, then the system passes all checks.
- Trust: Ensure audit logs capture all security protocol applications.

## What this story built

A deliberately *scoped* security-compliance layer under `src/security/`:

- `encryption.js` — AES-256-GCM encrypt/decrypt, a FIPS-140-2-*approved* algorithm and key
  length, with a fresh random IV per call and the GCM auth tag checked on decrypt so a tampered
  ciphertext throws rather than silently decrypting into garbage.
- `auditedEncryption.js` — wraps both functions so every call, success or failure, is written to
  the audit log — reusing `createAuditLog` from STORY-001/STORY-002 rather than a third logging
  mechanism.
- `securityAudit.js` — `runSecurityAudit()` runs a small checklist of 3 checks this build actually
  controls and can verify for itself: the encryption algorithm/key length is approved, a tampered
  ciphertext is rejected, and STORY-002's role-based access control still denies an unauthorized
  edit and allows an authorized one. A failing or throwing check is reported as failed, not hidden
  behind an always-`true` result (`buildChecks()`/`runSecurityAudit()` accept injected checks so
  this is tested directly, not just observed to pass once).

`test/security-encryption.test.js` covers a round-trip encrypt/decrypt (happy path), a tampered
ciphertext rejected (encryption failure / security breach), decrypting with the wrong key rejected
(security breach), and every call landing in the audit log, success and failure alike.
`test/security-audit.test.js` covers the real checklist passing today, a deliberately-failing
check being reported as non-compliance, a throwing check treated as a failure rather than a pass,
and every check plus the overall run being audit-logged. All 25 tests in the repo pass (`npm test`).

### A decision worth recording: this does not claim full NIST 800-53 or a certified FIPS module

The story as given asks for two things no code change can fully deliver:

- **FIPS 140-2** certifies a specific, validated build of a cryptographic *module* — it is not a
  property you get just by picking an approved algorithm in code. Node's built-in `crypto`
  (OpenSSL) is not a CMVP-validated module in its default build. This build uses an
  *approved algorithm and key length* (AES-256-GCM) correctly; it does not and cannot certify the
  module itself.
- **"Comply with all requirements of NIST SP 800-53 for a moderate impact system"** is a baseline
  of roughly 300 controls spanning personnel security, physical security, configuration
  management, supply chain, incident response procedures, and more — most unrelated to code at
  all. No single story can satisfy that baseline.

Raised with the project owner before building (per the brief's own "the requirement turns out to
be... impossible as written, say so" rule); the owner confirmed building the smaller, honest
version instead: real encryption with real tamper detection, plus a small checklist that reports
pass/fail only on what this build actually controls, rather than a false claim of full compliance.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`, under that agreed scope

1. **Data encrypted as per FIPS 140-2** — accepted as "encrypted using a FIPS-140-2-approved
   algorithm and key length, correctly implemented," per the decision above; not a claim of a
   certified cryptographic module.
2. **Security audit passes all checks** — the 3-check scoped checklist (`runSecurityAudit()`)
   passes against this build today; not a claim of full NIST SP 800-53 compliance.
3. **Audit logs capture all security protocol applications** — every encrypt, decrypt, and audit
   check, success or failure, is recorded with a timestamp; tested directly.

## Not done yet

- Any real key management system (KMS/HSM) — keys are generated in-memory only, with no custody,
  rotation, or storage story.
- A CMVP-certified cryptographic module, or any path toward one.
- The remaining ~297 controls of the NIST SP 800-53 moderate baseline not covered by the 3-check
  list above.
- Persistence for the audit log (in-memory only, same as STORY-001/002).

## Confidence

**55%** that this story is complete and correct as a demonstration of real encryption with
tamper detection and an honest, narrow compliance checklist; explicitly **not** a claim that the
system is FIPS 140-2 certified or NIST SP 800-53 compliant, which would require a certified crypto
module, a real KMS, and controls well outside what a code story can build. Confidence in the
*scoped* claim would rise with persistent audit storage and a real KMS; the broader compliance
claim can only be addressed by procurement/certification work, not further code.
