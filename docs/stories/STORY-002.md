# STORY-002 — Implement Role-Based Access Control

As a content manager, I want role-based access control, so that only authorized personnel can edit content.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Content Manager
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-002** (Functional, must) — The system must support role-based access control for content creators and editors.

## How to build it

Implement RBAC using the CMS's built-in access control features.

## Failure paths you must handle

- Unauthorized access
- Incorrect role assignments
- Access logs not capturing events

## Where this fits

**Workspace:** CMS Dashboard · manage roles

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given a user role, when accessing the CMS, then permissions are enforced according to the role.
- [ ] Given an unauthorized user, when attempting to edit content, then access is denied.
- [ ] Trust: Ensure access logs capture all access attempts.

When every box above is ticked, stop and show the demo.
