# STORY-001 — Consolidate NTMWD Websites into Single Domain

As a website administrator, I want to consolidate NTMWD's websites into a single domain, so that users have a unified experience.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Website Administrator
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-001** (Functional, must) — The system must consolidate NTMWD's two current websites into a single domain (ntmwd.com) while retaining district subdomains.

## How to build it

Use the domain ntmwd.com and ensure all subdomains are retained as per the original structure.

## Failure paths you must handle

- Domain not reachable
- Subdomains not redirecting
- Data loss during migration

## Where this fits

**Workspace:** NTMWD Main Site

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the two current websites, when I initiate the consolidation process, then the websites are consolidated into ntmwd.com.
- [ ] Given a subdomain, when accessed, then it redirects correctly to the new domain.
- [ ] Trust: Ensure audit logs capture the consolidation process.

When every box above is ticked, stop and show the demo.
