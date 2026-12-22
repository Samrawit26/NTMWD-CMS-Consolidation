# STORY-006 — Implement Downtime Notification System

As a user, I want to be notified of application downtime, so that I can plan accordingly.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** User
**Blocked by:** STORY-005

## The requirement this satisfies

- **REQ-005** (Functional, must) — The system must notify users of application downtime, both for planned maintenance and unexpected outages.

## How to build it

Set up email alerts and on-site notifications for downtime events.

## Failure paths you must handle

- Notifications not sent
- Incorrect downtime alerts
- Notification logs not capturing events

## Where this fits

**Workspace:** NTMWD Main Site · view notifications

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [x] Given planned maintenance, when scheduled, then users receive email alerts.
- [x] Given an unexpected outage, when it occurs, then users see on-site notifications.
- [x] Trust: Ensure notification logs capture all alerts sent.

When every box above is ticked, stop and show the demo.
