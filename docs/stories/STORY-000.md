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

## Build status (as of this commit)

All nine tabs are built and reading live from `.colaberry/plan.json`, `.colaberry/progress.json`
and `.colaberry/manifest.json`:

- **Overview** — project identity, intake-quote empty state (none were supplied — not invented),
  release track with live verified-% per release and a "YOU ARE HERE" flag, next-story card,
  headline counts from `progress.totals`.
- **Outcomes** — empty state in Real mode (no measures defined yet); Sample mode shows 2
  illustrative, labelled measures.
- **Users & Use Case** — the 6 plan roles, each drilling into its cross-referenced stories via
  `derived.owners` (no narrative sentences exist yet for any story, which the tab says plainly).
- **Guardrails** — the 7 hard-rule requirements, each showing whether its linked stories'
  criteria are verified, via an enforcement matrix.
- **Systems** — empty state in Real mode (no systems named); Sample mode shows 2 illustrative
  systems, each drilling into a detail page, dot always grey.
- **Project Management** — a release Gantt plus a full story table with due/baseline dates and
  live status, each row drilling into its own detail (narrative, criteria, requirements fulfilled).
- **AI Agents** — built from story ownership (`derived.owners`), explicitly labelled as owners
  rather than scoped agents; "no runs recorded".
- **Knowledge Base** — the full requirements traceability table (gaps flagged) plus a local
  keyword search over the committed JSON (not an AI call).
- **Data Model** — reads `command-center/data-model.json`, labelled "proposed, not built"; see
  the addendum below.

### A design choice worth recording: what counts as a "card" under criterion 1

"Every card drills down one level" is read here the same way STORY-000 in the Dallas LMS build
read it: as applying to **list-item cards** — ones that represent one entry of a larger
collection (a role, a story, a system, a requirement, an owner). A handful of blocks use the same
`.card` CSS class purely for visual consistency but are not list items: the Overview hero
(the project's own identity, not a collection entry) and the Outcomes measure cards (each already
shows everything the spec asks for — baseline, target, how it's measured — with nothing further
behind it). These stay static, without the `.clickable` class, and are not counted as a violation.
Every other card in the build is wrapped in a link to its own detail view, including a real fix
made during this pass: the Systems tab's cards were plain, non-clickable `<div>`s until now.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`, each verified by reading the code, not assumed

1. Every tab is reachable from the nav; every list-item card (with the documented exception above)
   is wrapped in a link to a detail view.
2. Sample mode renders a visible SAMPLE banner on every tab that substitutes illustrative content;
   tabs whose content is identical in both modes (Guardrails, Project Management, Knowledge Base,
   Data Model) have nothing sample-specific to mislabel.
3. No plan or progress content is hard-coded; only the Sample-mode illustrative constants are
   (by design, and always shown behind a SAMPLE label).
4. The "Data as of" stamp with staleness warning renders in the page header on every tab.
5. Real mode never claims a number, connection or result the repo hasn't produced: Outcomes shows
   an honest empty state, Data Model is clearly labelled "proposed, not built" rather than claimed
   as a real schema, Systems shows grey dots labelled "not checked from here", Guardrails/
   Knowledge Base compute enforcement from real `progress.json` data only, Agents says "no runs
   recorded" literally rather than a fabricated success rate.

`progress.totals.stories_verified` stays `0` — that field is the platform's own determination
(`verification.state`, still `null` for this story), not something this build can set for itself.
`criteria_passed` is `5`, which is this build's own claim, backed by the commit.

## Addendum: the Data Model gap, closed

A later demo-build brief (for a clickable preview of the finished app) required
`command-center/data-model.json` to exist before it could proceed, and its own stop condition
said to treat that absence as STORY-000 being unfinished rather than invent tables. This addendum
closes that gap: `command-center/data-model.json` now holds 21 proposed entities covering all 18
requirements and 17 stories in `plan.json`, explicitly labelled `"status": "proposed, not built"`
— a design to review before any table is created, not a claim that a database exists. The Data
Model tab in `assets/app.js` now loads that file (tolerating its absence, same as every other
optional data source in this app) and renders a card per entity drilling into its fields and
relationships, the same list-then-detail pattern used by every other tab.

## Not done yet

- The push webhook (Step 1) — `gh` is not available in this environment, so it needs the manual
  fallback from the portal's "If that did not work" panel instead.
- GitHub Pages (Step 4) — not yet requested.
