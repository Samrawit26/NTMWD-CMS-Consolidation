# STORY-008 — Develop Employee Communications Portal

As an employee, I want a centralized portal, so that I can access internal communications easily.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Employee
**Blocked by:** STORY-007

## The requirement this satisfies

- **REQ-010** (Functional, must) — The system must redesign and implement the NTMWD Internal Portal on Microsoft 365 SharePoint.

## How to build it

Redesign and implement the portal using Microsoft 365 SharePoint.

## Failure paths you must handle

- Portal not accessible
- Document upload failures
- Usage analytics not capturing events

## Where this fits

**Workspace:** Employee Portal · access communications

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the SharePoint platform, when accessed, then the portal is available for internal communications.
- [ ] Given a document, when uploaded, then it is accessible to authorized employees.
- [ ] Trust: Ensure portal usage analytics are collected.

When every box above is ticked, stop and show the demo.
