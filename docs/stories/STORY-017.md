# STORY-017 — Return Sensitive Information Consistently with NTMWD Policy

As a compliance officer, I want the system to return all sensitive information received from NTMWD in a manner consistent with NTMWD policy on sanitization of information system media, so that data handling complies with organizational standards.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Compliance Team
**Blocked by:** STORY-016

## The requirement this satisfies

- **REQ-017** (Safety, must) — The system must return all sensitive information received from NTMWD in a manner consistent with NTMWD policy on sanitization of information system media.

## How to build it

Implement data sanitization procedures that align with NTMWD's policy for handling sensitive information.

## Failure paths you must handle

- Policy non-compliance
- Sanitization failure
- Data handling error

## Where this fits

**Runs headless:** Data Sanitization Process — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given sensitive information, when it is returned, then it is sanitized according to NTMWD policy.
- [ ] Given a policy update, when the system is updated, then all future data handling complies with the new policy.
- [ ] Trust: All data returns are logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
