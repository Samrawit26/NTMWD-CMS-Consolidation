# STORY-012 — Migrate Existing Content to New Site

As a content manager, I want to migrate existing content from the two current websites into the new consolidated site, so that all information is centralized.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Content Management Team
**Blocked by:** nothing — you can start this now

## The requirement this satisfies

- **REQ-003** (Functional, must) — The system must provide tools to migrate existing content from the two current websites into the new consolidated site.

## How to build it

Develop a migration tool that can extract content from the current websites' databases and import it into the new site's CMS.

## Failure paths you must handle

- Content format mismatch
- Database connection failure
- Data loss during migration

## Where this fits

**Workspace:** Content Migration Tool

## Acceptance — your stop condition

Tick each box as it genuinely passes. This file is yours — the platform reads
the same criteria out of `.colaberry/progress.json`, which Claude Code keeps in
step (see the managed block in CLAUDE.md). Ticking something you have not
actually met only misleads you.

- [ ] Given the existing content from two websites, when the migration tool is used, then the content is successfully migrated to the new site.
- [ ] Given an invalid content format, when the migration tool is used, then an error message is displayed.
- [ ] Trust: All migrated content is logged with timestamps and user IDs.

When every box above is ticked, stop and show the demo.
