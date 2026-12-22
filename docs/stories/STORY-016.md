# STORY-016 — Ensure Data Ownership and Availability

As a data manager, I want to ensure data collected remains under the ownership of NTMWD and is available on request, so that data governance policies are upheld.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Data Governance Team
**Blocked by:** STORY-015

## The requirement this satisfies

- **REQ-016** (Safety, must) — The system must ensure data collected remains under the ownership of NTMWD and is available on request.

## How to build it

Implement data access controls and logging to ensure data is only accessed by authorized users and is available on request.

## Failure paths you must handle

- Unauthorized data access
- Data request delay
- Ownership verification failure

## Where this fits

**Runs headless:** Data Management System — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a data request, when the request is made, then the data is provided to the requester.
- [ ] Given a data ownership dispute, when the issue is reviewed, then ownership is verified and documented.
- [ ] Trust: All data requests and ownership verifications are logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
