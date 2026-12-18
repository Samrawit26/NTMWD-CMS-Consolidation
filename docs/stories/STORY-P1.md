# STORY-P1 · Orient to the pursuit

**As** the proposal lead, **I want** to orient on the NTMWD CMS Consolidation pursuit,
**so that** I know what R0 has already built and what the solicitation actually requires before any drafting starts.

## Done means

- Given the gov project, when R1 opens, then P1 is unblocked and points to the Command Center and the connected demo already built in R0.
- Given the solicitation blueprint, when I read it, then I can name the scoring rubric, the required forms, and the page limits before any drafting.
- Trust: the orientation cites the real solicitation; it never invents a requirement, a form, or a limit.

## What this orientation confirmed

**Criterion 1 — Command Center and connected demo, built in R0: CONFIRMED.**

- `index.html` (repo root) + `assets/app.js` / `assets/app.css` — the Command Center
  (STORY-000), reading `.colaberry/plan.json`, `.colaberry/progress.json`, and
  `.colaberry/manifest.json` at runtime, per this repo's own `CLAUDE.md`.
- `demo/index.html`, `demo/demo-spec.json`, `demo/standalone.html`, plus the platform
  engine under `docs/demo-kit/` — the connected demo (STORY-900), documented and
  verified end to end in `docs/stories/STORY-900.md` (17 nav screens render, 117 sample
  rows each open a detail page, one real interactive decision works, confidence 90%).

Both exist on disk in this repository exactly as `docs/STORIES.md` describes them, and
r0's own stated goal — "A running Command Center and a connected demo" — is met. P1 has
what it needs from R0 to be unblocked.

## What this orientation could not confirm

**Criterion 2 — naming the scoring rubric, required forms, and page limits from the
solicitation blueprint: NOT CONFIRMED. Blocked.**

No solicitation document, scoring rubric, form list, or page-limit figure exists
anywhere in this repository. Checked directly, not assumed:

- Full-repo search for "blueprint," "proposal," "rubric," "scoring," and "page limit" —
  the only hits are the literal release name "Proposal" (`r1` in `.colaberry/plan.json`)
  and an unrelated AI-capability "scored against this rung" note in `docs/agent/`.
- `docs/STORIES.md` states plainly: **r1 · Proposal has no stories in it yet.**
- The sibling GitHub repository named `WEBSITE-DEVELOPMENT-AND-SUPPORT` was checked on
  the chance the pursuit material lived there instead — it is in fact a different,
  unrelated build (a City of Dallas Online Learning Management System repo) and holds
  no NTMWD solicitation material either.
- No GitHub issues or pull requests exist on this repository that reference a
  solicitation, blueprint, or pursuit material.
- No tool available in this session can call a `buildProposalBlueprint` or
  `reanalyzeProposalBlueprint` function, or resolve the Colaberry Enterprise project
  this pursuit's Tab Board material lives under — project lookups by name (NTMWD,
  Enterprise, Website Development and Support) all returned zero matches, and
  `.colaberry/connect.txt` holds an opaque token no available tool accepts.

**Trust — satisfied by refusing to guess.** Per this story's own trust criterion, no
scoring rubric, form, or page limit is named here, because none was found in a real
source. Inventing one to make this story look complete would be exactly what the trust
criterion forbids.

## What is needed to unblock criterion 2

One of:

1. The actual solicitation/RFP document (a file, an upload, or a direct link) that
   states the scoring rubric, the required forms, and the page limits, or
2. Working access to whatever system exposes `buildProposalBlueprint` /
   `reanalyzeProposalBlueprint` — this is not GitHub and not this repository; it is
   most likely the Colaberry Enterprise portal's pursuit/Tab Board material, which this
   session cannot currently reach, or
3. Confirmation that r1 genuinely has not been scoped yet, in which case criterion 2
   cannot be met until that scoping happens — not a gap in this orientation.

## Confidence

**100%** that criterion 1 is met, on the evidence above. **0%** — not low, zero — on
criterion 2, because there is nothing to be confident about yet: the source document
has not been located, and no number has been produced to be confident in. This is an
orientation story, not a drafting story, and it ends here rather than past this point.
