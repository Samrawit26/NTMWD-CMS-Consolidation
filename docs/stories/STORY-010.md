# STORY-010 — Finalize Security Features

As a security officer, I want all security features finalized, so that the system is fully compliant.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Security Officer
**Blocked by:** STORY-009

## The requirement this satisfies

- **REQ-018** (Safety, must) — The system must have clearly defined MFA support, admin access, audit logging, and security incident response.

## How to build it

Implement MFA, admin access controls, and audit logging.

## Failure paths you must handle

- Security features not implemented
- Incident response failures
- Audit logs not capturing events

## Where this fits

**Runs headless:** Security Finalization Job — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the CMS, when security features are finalized, then it meets all NTMWD security standards.
- [ ] Given a security incident, when reported, then it is handled as per protocol.
- [ ] Trust: Ensure security incident response logs are maintained.

When every box above is ticked, stop and show the demo.
