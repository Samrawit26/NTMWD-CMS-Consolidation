# STORY-900 · Build the connected demo

**As** the project owner, **I want** a clickable, sample-data preview of the finished NTMWD CMS
Consolidation app, **so that** stakeholders can see what the system will look like before any of
it is built for real.

## What this story built

- `docs/demo-kit/` — the demo-kit platform files (the rendering engine `index.html`, the contract
  `DEMO_SPEC_CONTRACT.md`, and the scaffold scripts `scaffold-demo-spec.mjs`,
  `scaffold-demo-events.mjs`, `scaffold-shape-to-screens.mjs`, `scaffold-kit-version.mjs`,
  `build-standalone.mjs`). These did not exist in this repo before this story; they were supplied
  as the kit this story depends on and are never edited by project-specific work.
- `command-center/data-model.json` — extended, not replaced. STORY-000's original `entities` array
  (read by the Command Center's own Data Model tab, `assets/app.js`) is untouched. A new `tables`
  array was added beside it: the same 21 tables and fields, with a `type` inferred from each
  field's own name (an `_id` suffix as a reference, `_on`/`_at` as a date or timestamp,
  `granted`/`passed`/`mfa_used`/`available_on_request` as yes-or-no) — this is the shape
  `scaffold-demo-spec.mjs` reads. No field was added, removed, or renamed, and no numeric ceiling
  was invented: none is stated anywhere in the plan's own requirements, so none is claimed.
- `command-center/operating-model.json` — states the business's shape: **`casefile`**, not written
  into `.colaberry/plan.json` (the platform's own file). See *the operating-model decision* below.
- `demo/index.html` — an unmodified copy of the engine.
- `demo/demo-spec.json` — scaffolded, then hand-refined: a named persona (Priya Patel, Website
  Administrator), one named user opened as the day's case (Dara Quinn, a Content Editor whose
  water-quality report was published today), believable NTMWD-flavored names in place of the
  scaffold's generic placeholders (website domains, subdomains, roles, content titles, audit
  checks, protocols, data-ownership categories, disaster-recovery plans, documentation pages,
  templates, posts), a navigation trimmed to match which stories own a screen and which run only in
  the background, coverage rows pointing at the real screen for every screen-owning story, and a
  `shown_as` line on every guardrail naming where in the sample it visibly holds.
- `demo/standalone.html` — the single-file, double-click-able build, with the refined spec inlined.
- `assets/app.js` — one link-only card added to the Overview tab ("Preview the finished app"),
  pointing at `demo/index.html`. The Command Center does not read `demo/demo-spec.json` and shows
  none of its sample values as its own.
- `docs/demo-kit/index.html` — two engine fixes, both generic (nothing project-specific), found
  while checking that a decision actually ripples: a **Reset demo** button, since every action
  mutates a row object the spec itself holds, so the only clean way back to the original sample is
  to re-parse it from a pristine JSON string saved at boot, not to try to undo the mutation; and a
  `PLAN` recompute on every render rather than once at boot, since a decision card or a live badge
  built from a stale plan kept showing a decision already made.

## The one decision waiting on a person

Tomas Mbeki (Content Editor) submitted "Board of Directors Meeting Notice — January" and it is
sitting in `in_review`. Priya Patel can **Publish** it or **Hold for changes**. Publishing: moves
the content item out of `in_review` (the held row, released), drops the "Content items" nav badge
from 1 to 0 (the badge, clearing), and adds a line to the access-log activity feed naming her and
the title (the log, signed by a person) — all three results the brief names, from one click. The
engine surfaces this automatically: `content_item.actions[].when` is the only thing this story
wrote, and the engine's own `planDecisionCards` scans every entity's actions against its rows and
puts a matching one on the Today screen as a decision card, with no further wiring. **Reset demo**
(next to the plan version, in the permanent banner) puts it back to `in_review` and brings the card
back, so a stranger can try it more than once.

## The operating-model decision

**`casefile`**, around `user`. Six of the plan's eighteen requirements (REQ-002 role-based access,
REQ-008 privacy/consent, REQ-009 authentication, REQ-016 data ownership, REQ-017 sanitization,
REQ-018 MFA/admin/audit/incident response) are all answerable by the same question: *what does
this system hold about this person, and what have they done*. The data model backs that
structurally, not just in the requirement text — more tables point at `user`
(`access_log_entry.user_id`, `authentication_attempt.user_id`, `content_item.owner_user_id`,
`employee_communication_post.posted_by_user_id`, `downtime_notification.acknowledged_by_user_id`,
`page_template.created_by_user_id`, `privacy_consent_record.user_id`) than at any other table —
which is the same structural rule the demo engine itself uses to decide what "the work" is about.
Full evidence is recorded in `command-center/operating-model.json`.

## Which stories show where

Ten stories own a dedicated screen: STORY-001 (Websites), STORY-002 (Roles), STORY-004
(Performance metrics), STORY-005 and STORY-013 (Authentication attempts), STORY-006 (Downtime
notifications), STORY-008 (Internal portal posts), STORY-011 (Documentation), STORY-012 (Content
migration jobs), STORY-014 (Page templates). The remaining seven — STORY-003, 007, 009, 010, 015,
016, 017 — are security, privacy, hosting, and compliance work with no screen of their own; they
appear as activity-log lines and are represented structurally through the guardrail rows on the
Rules screen instead. `demo/demo-spec.json`'s `coverage` array states this for all seventeen
stories, never silently.

The plan's own `agents` list is empty (`.colaberry/plan.json` has not scoped any agents yet), so
the roster screen says exactly that — "The plan names no agents yet" — rather than inventing a
team. Every event in the sample timeline still carries a real actor (mostly the build's own
runtime, since no agent is named to attribute work to).

## Known rough edges, named rather than hidden

- `.colaberry/manifest.json` does not carry `plan_version` or `plan_sha256`. Rather than leave the
  banner reading "plan unversioned," `demo/demo-spec.json`'s `source.plan_version` names the
  manifest's own `truth_revision` (`truth-rev-0`), and `source.plan_sha256` is a real SHA-256 of
  `.colaberry/plan.json` as committed, computed rather than invented. If the platform later adds
  real `plan_version`/`plan_sha256` fields to the manifest, re-running the scaffold picks those up
  instead.
- The 17 timeline events were generated per-story by the scaffold's own event builder before this
  story's hand-refinement pass, so a few of Dara Quinn's timeline marks on the Today screen carry
  story-title language ("Return Sensitive Information Consistently with NTMWD Policy") rather than
  a line written in her own voice. The facts she's shown with directly — her role, her published
  report, her MFA sign-in, her consent record, one granted and one denied access-log entry — were
  hand-written for this story; the generic event action text for the other fifteen stories was not,
  for scope reasons.
- Several background-only entities (security audit checks, protocol events, disaster-recovery
  plans, data-ownership records, sanitization requests, hosting records, performance metrics,
  documentation pages, templates, internal posts) got a lighter naming pass than the user-facing
  screens — enough to replace the scaffold's "Title A / Title B / Title C" placeholders with
  plausible NTMWD-flavored text, not a full hand-authored scenario for every row.

## Verified

A headless pass against `demo/demo-spec.json` confirmed: every one of the 17 nav screens renders
without error; every one of the 117 sample rows across all 21 entities opens its own detail page
one level down from wherever it's listed; the permanent banner names the plan version and hash
(not "unversioned"); the trust timeline renders; every one of the 7 guardrails has a `shown_as`
line; and the `coverage` array gives all 17 stories either a real screen link or an honest
`screen: null` note. The same pass also caught and fixed two real defects this story's first
refinement pass had missed: `data_ownership_record` had one sample row stating
`available_on_request: false`, which directly contradicted REQ-016 (all collected data must be
available on request) — now `true` on every row, so no sample row breaks a guardrail — and several
background entities still carried the scaffold's unrefined placeholders ("Role B" / "Action B",
"Method B".."F", "Body A".."F", "Layout components A".."F", and a requester named "You") in rows
this story's first naming pass skipped; all are now real, fictional, business-appropriate text. No
field in the data model is marked restricted, so "no restricted field holds a value" holds because
there is nothing to restrict yet — the scaffold would honor a `RESTRICTED` note the moment one is
added. A further pass simulated the decision itself end to end against the live engine: the
Publish button appears on the Today screen and on the content item's own detail page, clicking it
removes the decision card, clears the nav badge, and adds a signed line to the activity log; Reset
demo restores all three. The same pass found and fixed two more real defects: `content_item` and
`employee_communication_post` both have their own `title` field but the scaffold had titled them
`{owner_user_id} · {updated_at}` instead, so every content item and portal post read as a person
and a timestamp rather than its actual headline — now `{title}` (and `{title} · {posted_at}` for
posts, matching how `documentation_page` was already titled). `demo/standalone.html` was rebuilt
from the corrected spec and re-checked the same way.

## Not done yet

- Publishing the demo link through the portal's own "Your demo link" flow — not directly
  actionable from here; the standalone file is ready for it.
- A deeper hand-authored pass on the fifteen stories' worth of generic event text.
- Having the platform add real `plan_version`/`plan_sha256` to `.colaberry/manifest.json`
  (platform-owned file, outside this story's scope) so the demo can show its real value instead of
  the `truth_revision`-derived stand-in.

## Confidence

**90%** that the connected demo is correct, navigable end to end, honestly represents what the plan
and data model currently say, and that its one interactive decision actually works — nav to detail
to publish to badge to log to reset, simulated headlessly end to end against the live engine, not
just inspected. The remaining gap is the generic event-text pass named above, a scope trade-off
rather than a defect.
