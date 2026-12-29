# STORY-007 — Implement Privacy Protections

As a privacy officer, I want privacy protections in place, so that user data is secure.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Privacy Officer
**Blocked by:** STORY-005 (already built; reused, not rebuilt)

## The requirement this satisfies

- **REQ-008** (Safety, must) — The system must implement privacy protections including data encryption and user consent management.

## What this story built

A walking-skeleton privacy layer under `src/privacy/`, reusing every adjacent
story's work rather than duplicating it:

- `userDataStore.js` — `createUserDataStore()` encrypts every value under
  STORY-003's AES-256-GCM `encrypt()`/`decrypt()` before storing it, and
  decrypts on read. A tampered/corrupted record fails the auth-tag check on
  read rather than returning corrupted plaintext — the "data breach"/
  "encryption failure" failure path.
- `consentManager.js` — `createConsentManager().recordConsent()` logs every
  consent decision, granted or declined, reusing `createAuditLog` from
  STORY-001. A malformed submission is still logged, as invalid, rather than
  silently dropped before it reaches the log — the "consent logs not
  capturing events" failure path.
- `privacyImpactAssessment.js` — `runPrivacyImpactAssessment()`, mirroring
  STORY-003's `securityAudit.js`: a small, honest checklist of privacy
  controls this build actually has (encryption-at-rest, tamper detection,
  consent logging wired up), each check and the overall run logged.
- `privacyImpactScheduler.js` — `createPrivacyImpactScheduler()` runs the
  assessment immediately and then on a recurring interval until stopped —
  the "conducted *regularly*" half of the trust criterion, with an
  injectable timer so the cadence itself is testable without a real clock.
  Starting an already-running schedule does not stack a second timer
  (idempotent).
- `server.js` — `createPrivacyServer()` exposes it over real HTTP:
  `POST /consent`, `POST /user-data`, `GET /user-data/:userId/:field`, and
  `POST /privacy-assessment/run` — the last one gated to a new
  `manage_privacy` action, granted to `admin` and the new `privacy_officer`
  role, reusing STORY-002/005's `authorizeAndLog` rather than a parallel
  access-control mechanism.
- `src/access-control/roles.js` — added `ACTIONS.MANAGE_PRIVACY` and the
  `privacy_officer` role (already named in `plan.derived.roles`, not
  previously wired into the code) to the existing permission table, rather
  than a second table.

`test/privacy-user-data-store.test.js`, `test/privacy-consent-manager.test.js`,
`test/privacy-impact-assessment.test.js`, and `test/privacy-impact-scheduler.test.js`
cover each module directly. `test/privacy-server.test.js` covers the end-to-end
behavior over real HTTP, including the access-control gate. All 122 tests in
the repo pass (`npm test`), 23 of them new for this story.

### A decision worth recording: "regularly" needed a scheduler, not just a checklist

The other two criteria are satisfied by a single function doing the right
thing once. "Conducted regularly" is different — it is a claim about
*cadence over time*, which no single call can demonstrate. Rather than
leave it as an unfalsifiable claim or silently redefine it down to "can be
run," `privacyImpactScheduler.js` makes the cadence itself a tested,
injectable-timer behavior: starting it runs once immediately and then
again on every tick of its interval, and a test can prove exactly that
without waiting on a real clock, the same timer-injection approach
STORY-004/006/013 already use for a single bounded wait, extended here to
a recurring one.

### A decision worth recording: reused STORY-003's encryption and STORY-002/005's access control, built nothing new there

Per this story's own instruction to reuse STORY-005 rather than rebuild it,
and CLAUDE.md's general preference against duplicating what already exists:
no new crypto was written (STORY-003's `encrypt`/`decrypt` is used as-is),
and no new access-control mechanism was written (STORY-002's
`authorizeAndLog` and role table are extended with one new action and one
new role, not replaced). The only genuinely new logic is the
consent-logging rules and the assessment scheduler, which did not exist
anywhere else to reuse.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

- [x] Given user data, when stored, then it is encrypted. —
  `userDataStore.put()` always writes ciphertext (`test/privacy-user-data-store.test.js`
  proves the raw stored value differs from the plaintext given), and a
  tampered record is rejected on read rather than returned as corrupted
  data; tested directly and over real HTTP.
- [x] Given a user consent form, when presented, then user consent is
  logged. — `consentManager.recordConsent()` writes a `consent_recorded`
  audit entry for both a granted and a declined decision, and still logs
  (as `invalid_submission`) a malformed one rather than dropping it
  silently; tested directly and over real HTTP.
- [x] Trust: Ensure privacy impact assessments are conducted regularly. —
  `privacyImpactScheduler.js` runs the checklist immediately on `start()`
  and again on every subsequent interval tick until `stop()`, proven with
  an injectable timer standing in for a real recurring clock.

## Not done yet

- A real key management system (KMS/HSM) — `userDataStore.js` uses an
  in-memory key via STORY-003's `generateKey()`, the same limitation
  STORY-003 itself already documents.
- A real consent-form UI — `consentManager.js` logs a consent decision it
  is given; nothing here renders or serves an actual form.
- A real, formal privacy impact assessment process (legal review, DPIA
  documentation, sign-off) — `privacyImpactAssessment.js` is an automated
  checklist of what this build can verify about itself, not a claim of a
  complete, compliance-grade PIA process.
- The scheduler's default interval (24 hours) is a placeholder; no actual
  cadence requirement was specified by the project owner.
- Right-to-erasure / data-subject-request handling — storing and reading
  consent/user data is built; deleting it on request is not, and is not
  named in this story's criteria.

## Confidence

**60%** that this story is complete and correct as a demonstration of the
three named mechanisms — encryption at rest, consent logging, and a
regularly-run privacy checklist are all real, tested directly and over real
HTTP, and reuse rather than duplicate STORY-002/003/005's existing work.
Not a claim of a complete, legally sufficient privacy program (that needs a
real KMS, a real consent-UI, and an actual formal PIA process this
environment cannot provide). Confidence would rise with the project owner
confirming what cadence "regularly" should actually mean, and with a real
key-management system in place.
