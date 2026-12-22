# STORY-009 — Establish Managed Hosting Services

As a system administrator, I want managed hosting services, so that the website remains operational and secure.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** System Administrator
**Blocked by:** STORY-007

## The requirement this satisfies

- **REQ-011** (Functional, must) — The system must provide fully managed hosting services for the public-facing website/content section.

## How to build it

Set up managed hosting services and monitor uptime and security incidents.

## Failure paths you must handle

- Hosting downtime
- Security incidents not resolved
- Hosting logs not capturing events

## Where this fits

**Runs headless:** Hosting Service Job — no page shows this; it is background work.

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the CMS, when hosted, then it remains operational 99.9% of the time.
- [ ] Given a security incident, when it occurs, then it is resolved within SLA.
- [ ] Trust: Ensure hosting logs capture uptime and incidents.

When every box above is ticked, stop and show the demo.
