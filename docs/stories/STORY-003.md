# STORY-003 — Implement Basic Security Compliance

As a security officer, I want the system to comply with basic security requirements, so that data integrity is maintained.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Security Officer
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-007** (Safety, must) — The system must adhere to security requirements outlined in the scope of work, including FIPS 140-2 for encryption.
- **REQ-013** (Safety, must) — The system must comply with all requirements of NIST SP 800-53 for a moderate impact system.

## How to build it

Apply FIPS 140-2 encryption and ensure compliance with NIST SP 800-53.

## Failure paths you must handle

- Encryption failure
- Non-compliance with NIST
- Security breaches

## Where this fits

**Runs headless:** Security Compliance Job — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the CMS, when security protocols are applied, then data is encrypted as per FIPS 140-2.
- [ ] Given a security audit, when conducted, then the system passes all checks.
- [ ] Trust: Ensure audit logs capture all security protocol applications.

When every box above is ticked, stop and show the demo.
