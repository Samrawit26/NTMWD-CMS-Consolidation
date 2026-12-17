# STORY-000 · Build your Command Center

**As a** builder, **I want** one page that shows what I am building and how far along it is, **so that** I can see my own project and demo from it.

## Done means

- Given the Command Center, when it is opened, then every tab is reachable and every card drills down one level.
- Given sample mode, when any tab is shown, then the sample data is visibly labelled as sample.
- Given the Command Center, when any tab renders, then `.colaberry/plan.json` and `.colaberry/progress.json` are both committed in this repo and every tab reads its content from them at runtime rather than from hard-coded values.
- Given the Command Center, when any tab is shown, then `.colaberry/manifest.json` is committed in this repo and every tab shows how old that data is and warns when the age exceeds a week.
- Trust — no tab shows a number, a connection or a result the project has not actually produced.

## What the platform understands about this project

**NTMWD CMS Consolidation** — a comprehensive SaaS CMS to consolidate NTMWD's websites, enhance
performance, and ensure security compliance.

- No numeric outcome targets are defined yet (`plan.derived.measures` is empty).
- No external systems are named yet (`plan.derived.systems` is empty).
- No scoped AI agent roster exists yet; the AI Agents tab (once built) will be built from story
  ownership instead, same as the owners list in `plan.derived.owners`.
- Roles in this plan: website administrator, content manager, security officer, user,
  administrator, privacy officer.
- 18 requirements are tracked (`plan.requirements[]`), 7 of them SAFE/hard-rule guardrails.
- `fulfilled_by` links on each requirement were inferred by matching requirement topic to story
  title and to the owner groupings in the build brief — this is plan authoring, not a verified
  build result, and should be reviewed.
- No intake "understanding" text (problem statement, success definition, pain points) was
  supplied with this build — `plan.derived.understanding` is correctly empty rather than invented.
- `progress.json`'s `verification` field per story is written by the platform once it reads this
  repo; this build leaves it `null` throughout, which the Overview tab reads as "not checked yet,"
  never as a zero.

## Build status (as of this commit) — paused at the Overview checkpoint

Per this story's own instructions ("Show me the Overview tab first and stop"), only the
**Overview** tab is built. The other eight tabs are reachable from the nav and each renders a
plain "not built yet" state — not locked, not greyed out, just honestly incomplete.

Overview, as built:

- Hero card with the project's name and descriptor, read from `plan.project` — no hard-coded text.
- Intake quotes (problem / success definition): empty state, honestly, since none were supplied.
- Release track: one segment per release (`r0` Foundation, `r1` Proposal, `r2` Full build-out —
  the demo target), each filled by the live percentage of its stories with `verification.state ===
  "verified"` in `progress.json`. All read 0% today because nothing has been verified yet.
  "YOU ARE HERE" marks the release holding the earliest-due unverified story.
- Next story to build: a card linking to the earliest-due story without a `"verified"` state —
  currently STORY-001.
- Headline counts (stories verified, criteria passed, points awarded): read directly from
  `progress.totals`, not recomputed by looping stories. A note alongside clarifies these only
  reflect what has actually been added to `progress.json` so far (currently just this story),
  not the full 18-story plan.
- Sample mode: a `SAMPLE_OVERVIEW` constant supplies illustrative numbers for the whole tab,
  clearly labelled, and is never read as fact.
- Data-as-of stamp and staleness warning (>7 days) render in the header on every tab, including
  the eight not-yet-built ones.

**None of the 5 acceptance criteria are ticked yet**, and that is correct, not an oversight: the
first criterion ("every tab is reachable and every card drills down one level") cannot be true
until the remaining eight tabs exist. `.colaberry/progress.json` carries this story with every
line `false`, waiting on "build the rest."

## Not done yet

- The other eight tabs (Outcomes, Users & Use Case, Guardrails, Systems, Project Management,
  AI Agents, Knowledge Base, Data Model).
- The push webhook (Step 1) — `gh` is not available in this environment, so it needs the manual
  fallback from the portal's "If that did not work" panel instead.
- GitHub Pages (Step 4) — not yet requested.
