# STORY-007 — Implement Privacy Protections

As a privacy officer, I want privacy protections in place, so that user data is secure.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Privacy Officer
**Blocked by:** STORY-005

## The requirement this satisfies

- **REQ-008** (Safety, must) — The system must implement privacy protections including data encryption and user consent management.

## How to build it

Implement data encryption and user consent management features.

## Failure paths you must handle

- Data breaches
- Consent logs not capturing events
- Encryption failures

## Where this fits

**Runs headless:** Privacy Protection Job — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given user data, when stored, then it is encrypted.
- [ ] Given a user consent form, when presented, then user consent is logged.
- [ ] Trust: Ensure privacy impact assessments are conducted regularly.

When every box above is ticked, stop and show the demo.
