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

## What this orientation could not confirm (as of 2026-12-19)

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

## Update — 2026-12-20: the real solicitation was supplied, criterion 2 confirmed

The project owner uploaded the actual RFP packet. It is now committed in this repo at
`docs/solicitation/RFP-27-025-P-Solicitation-Packet-2026-11-19.pdf` (unblock option 1
from the prior update, below). This is option 1 from "What is needed to unblock
criterion 2" below, resolved directly — not option 3 (r1 was simply unscoped); r1 was
unscoped in this repo because the source document had not reached it yet.

**RFP No. 27-025-P, "Website Development and Support."** Everything below is quoted or
summarized directly from that PDF, page references to the PDF's own pagination.

**⚠ Proposal Due Date and Time: Monday, December 21, 2026, 10:00 AM Central** (packet
cover page and Solicitation Summary §2). Submittals go electronically to
`ntmwd.bonfirehub.com`, or as a signed, sealed hard copy to NTMWD Procurement at 501 E.
Brown Street, Wylie, TX 75098. Late proposals are rejected unopened — no exception.

**Scoring rubric (Evaluation Criteria, p.12):**

| Criterion | Covers | Weight |
|---|---|---|
| Company Overview, Qualifications and Personnel Experience | Sections 1–2 | 20% |
| Methodology and Approach | Sections 3–4 | 30% |
| Prior Experience Completing Similar Projects | Section 5 | 30% |
| Price | — | 20% |

**Required forms (Proposal Response Forms, p.29–35, plus the Proposal Checklist on
p.11):** Proposal Pricing Form(s); Cooperative Purchasing Provision (acceptance
optional); Insurance Review Verification; Subcontractor Agreement Verification;
Organizational Summary Information (with a current W-9); Insurance Affidavit; Vendor
Supplemental Information; Proposal Endorsement Form (must be signed to be considered
responsive); Prohibition on Contracts with Companies Boycotting Energy Companies
(Texas Gov't Code Ch. 809 certification); Prohibition on Contracts with Companies that
Discriminate Against Firearm & Ammunition Industries (Texas Gov't Code Ch. 2274
certification). Also required, ahead of these: a signed Cover Letter, Table of
Contents, Disclosure Statements, signed acknowledgement of any issued addenda, and a
completed copy of the Proposal Checklist itself (p.11).

**Page limits — only one is stated in the document.** The Cover Letter has an explicit
**1-page limit** (p.5). No other section carries a stated page limit anywhere in the
packet; this orientation does not invent one where the source is silent. Format rules
that do apply across the whole proposal (p.4): 10-point minimum font, 8.5"×11" paper,
1" margins, single- or double-sided, single-spaced, numeric index tabs per section,
uniquely numbered pages within each section.

**Cross-check against this repo's own requirements:** the RFP's scope of work is, point
for point, where `.colaberry/plan.json`'s 18 requirements came from — e.g. REQ-009
("identification and authentication mechanisms that integrate with NTMWD's existing
network technologies") is Section 4's own line: *"Offeror shall describe identification
and authentication requirements for the system and describe integration with NTMWD
network technologies. If the proposed system is to be hosted outside of the NTMWD
network access can be used through single sign-on (SSO) integration with multi-factor
authentication (MFA)"* (p.7) — which is exactly what STORY-013's walking skeleton
demonstrates. REQ-010 (SharePoint Internal Portal), REQ-004 (performance/caching/image
optimization), REQ-007/013/018 (FIPS 140-2, NIST SP 800-53 moderate, MFA/audit
logging/incident response) all trace the same way. This is strong independent
confirmation that the requirements already in this repo are not invented — they are
drawn from the real solicitation, now itself on disk.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

1. **R1 unblocked, points to R0's Command Center and demo** — already confirmed above.
2. **Scoring rubric, required forms, and page limits named** — confirmed above, directly
   from `docs/solicitation/RFP-27-025-P-Solicitation-Packet-2026-11-19.pdf`, now
   committed in this repo.
3. **Trust: cites the real solicitation, invents nothing** — every figure above is
   quoted or paraphrased with a page cite from the real PDF; where the document is
   silent (page limits beyond the cover letter), that silence is stated, not filled in.

## Confidence

**100%** on all three criteria. Criterion 1 was always solid. Criterion 2 is no longer
a search problem — the source document is in hand and committed, and the numbers above
are read directly off it. The one residual flag for whoever drafts the proposal next:
the due date is **December 21, 2026, 10:00 AM Central** — this orientation surfaces that
as an urgent fact, not a drafting task of its own.

## Update — 2026-12-21: solicitation CANCELLED on the Bonfire portal

The project owner reports checking the official Bonfire listing for this opportunity —
**NTMWD Bonfire project 263472**, the portal record for RFP No. 27-025-P, "Website
Development and Support" — directly. The listing now shows status **CANCELLED**, and
the portal states **submissions are no longer being accepted**.

This is recorded here as the project owner's direct, first-hand report. An attempt in
this session to fetch `https://ntmwd.bonfirehub.com/opportunities/263472` independently
returned HTTP 403 (the portal requires an authenticated session), so this update cannot
be corroborated by a second, independent fetch from here — per this story's own trust
rule, that limitation is stated rather than papered over with an unverified "confirmed."

**What this does and does not change:**

- Criteria 1–3 above are unaffected and remain `true` — they concern facts read
  directly off the RFP packet itself (the rubric, the forms, the one stated page
  limit), and the packet's own content has not changed. The orientation this story
  performed was accurate as of the document it read.
- What has changed is the opportunity's live status on the issuing portal, as of
  **2026-12-21**, the same day the packet's own stated due date
  (**December 21, 2026, 10:00 AM Central**) fell. The solicitation this packet
  describes is no longer open for submission.
- **This should block any proposal-drafting work in r1** until the project owner
  confirms next steps (e.g., a re-bid, an amended solicitation, or the pursuit being
  dropped). Continuing to draft a proposal against a cancelled solicitation would not
  serve the project.

**Residual flag for whoever picks this up next:** get this cancellation confirmed a
second way if possible (a screenshot of the Bonfire listing, or an email/notice from
NTMWD procurement), since this session could not reach the portal itself to verify it
independently.

## Correction — 2026-12-21: the listing is still open

The project owner checked the Bonfire portal directly and reports RFP No. 27-025-P
(project 263472) is **still open** — the prior "CANCELLED" report above does not hold.
Source of the discrepancy is not established (a stale screen, a different listing, or
a status that changed back); either way, this session treats the project owner's direct
portal check as the current fact over the earlier second-hand report.

**What this means:** the block on r1 proposal-drafting work from the update above is
lifted. The solicitation is live, and the due date/time already named in this story —
**December 21, 2026, 10:00 AM Central** — governs. Whoever picks this up next should
confirm with the project owner what time it is relative to that deadline before
treating any drafting work as still useful.

## Outcome — 2026-12-29: the deadline passed without a submission

Confirmed directly with the project owner: no proposal was submitted for RFP No.
27-025-P by the December 21, 2026, 10:00 AM Central deadline. The RFP's own language
leaves no path around this — *"NTMWD will not consider late proposals"* and *"Late bids
or proposals will not be accepted"* (`docs/solicitation/RFP-27-025-P-Solicitation-Packet-2026-11-19.pdf`).
This pursuit's live-cycle outcome is: **not submitted, cycle closed**.

**What this does and does not change:**

- Criteria 1–3 remain `true` — they are about correctly reading and orienting against
  the RFP packet, which this story did accurately. That work was not wasted; the
  Section 3/4 drafts and the RFP orientation it produced can carry forward to a future
  cycle for the same or a similar scope.
- Any further drafting toward *this* submission (Sections 3/4, the STORY-P2 client
  email, forms) is now moot for RFP 27-025-P specifically, not because the work was
  wrong, but because there is no longer a submission to send it into.
- The reason the deadline was missed was not established in this session (capacity, a
  go/no-go decision made elsewhere, a scheduling gap) — that is for the project owner
  and Ali to know, not something to guess at here.
- STORY-P2's draft client email was rewritten accordingly
  (`docs/pursuit/STORY-P2-draft-email-to-client-contact.md`) from a post-submission
  follow-up into a relationship-preserving note for a firm that did not make this
  cycle, held for Ali to decide whether to send at all.

**For whoever picks this up next:** if NTMWD reissues this solicitation or a similar
one, the RFP orientation, Section 3/4 drafts, and client-contact/relationship material
already built here are reusable starting points, not a clean restart.
