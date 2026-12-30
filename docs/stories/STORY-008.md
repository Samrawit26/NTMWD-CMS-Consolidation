# STORY-008 — Develop Employee Communications Portal

As an employee, I want a centralized portal, so that I can access internal communications easily.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** Employee
**Blocked by:** STORY-007 (already built; reused, not rebuilt)

**This is the last story in the plan.**

## The requirement this satisfies

- **REQ-010** (Functional, must) — The system must redesign and implement the NTMWD Internal Portal on Microsoft 365 SharePoint.

## A decision worth recording, made before writing any code

This environment has no Microsoft 365/SharePoint tenant, credentials, or
network access to one — and unlike most other stories' external-system
gaps, SharePoint here is not just one call a feature happens to make, it
is the platform the requirement names directly. Flagged to the project
owner before starting (per this story's own "stop and ask if you need
access to an external system you do not have" instruction); the owner's
decision was to build the same kind of honest, timed stand-in every other
external-system gap in this build already uses (STORY-001/004/012/013),
not to treat this as blocked. Everything below demonstrates the three
acceptance criteria's *behavior* against that stand-in — it is explicitly
not a claim that NTMWD's real SharePoint tenant has been configured or
redesigned.

## What this story built

A walking-skeleton employee portal under `src/portal/`, reusing STORY-007's
encryption and STORY-002/005/007's access control rather than rebuilding
either:

- `sharePointClient.js` — `createSharePointClient()`, a stateful stand-in
  for the Microsoft 365 SharePoint API (`checkAvailability()`,
  `uploadDocument()`, `getDocument()`), the same kind of placeholder
  `backend.js` and `legacySource.js` are for their own external systems.
- `documentStore.js` — `createDocumentStore()` encrypts a document under
  STORY-003's AES-256-GCM `encrypt()` (the same module STORY-007's
  `userDataStore.js` reuses) before it ever reaches the SharePoint
  stand-in, and decrypts on read. Every call to the stand-in is wrapped in
  an explicit timeout and a capped retry count per CLAUDE.md — a timeout is
  not retried, other failures are, then surface as a clear
  `PortalUnavailableError` ("portal not accessible" / "document upload
  failures").
- `usageAnalytics.js` — `createUsageAnalytics().recordEvent()` logs every
  portal usage event (`portal_view`, `document_view`, `document_upload`)
  via STORY-001's `createAuditLog`. A malformed event is still logged, as
  invalid, rather than dropped — the "usage analytics not capturing
  events" failure path, the same shape as STORY-007's `consentManager.js`.
- `src/access-control/roles.js` — added `ACTIONS.ACCESS_PORTAL` and an
  `employee` role to the existing permission table (the same kind of
  additive change STORY-007 made for `privacy_officer`), so "accessible
  to authorized employees" is an enforced, testable gate.
- `server.js` — `createPortalServer()` exposes it over real HTTP:
  `GET /portal/status`, `POST /documents`, `GET /documents/:docId`, every
  route gated to `access_portal` via STORY-002/005's `authorizeAndLog`,
  and every successful access recorded as a usage-analytics event.

`test/portal-sharepoint-client.test.js`, `test/portal-document-store.test.js`,
and `test/portal-usage-analytics.test.js` cover each module directly.
`test/portal-server.test.js` covers the end-to-end behavior over real HTTP,
including the access-control gate for both routes. All 140 tests in the
repo pass (`npm test`), 18 of them new for this story.

### A decision worth recording: no real user identity, only a role claim

`server.js` uses the `X-User-Role` header both to decide access and as the
`userId` recorded in analytics events — there is still no real identity
provider wired into this part of the build (STORY-013's real
authentication exists but is not yet connected here), the same limitation
STORY-002 and STORY-005's own servers already have for the same reason.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

- [x] Given the SharePoint platform, when accessed, then the portal is
  available for internal communications. — `GET /portal/status` calls
  `documentStore.checkAvailability()` against the SharePoint stand-in,
  gated to the `access_portal` action; tested directly and over real HTTP,
  including the 403 path for an unauthorized role.
- [x] Given a document, when uploaded, then it is accessible to authorized
  employees. — `POST /documents` encrypts and uploads; `GET /documents/:docId`
  decrypts and returns it only to a role with `access_portal`; a different
  role is denied with 403. Tested directly (including proving SharePoint
  itself only ever sees ciphertext) and over real HTTP.
- [x] Trust: Ensure portal usage analytics are collected. — every
  authorized `portal_view`, `document_view`, and `document_upload` writes
  a `portal_usage` audit entry with `outcome: 'collected'`.

## Not done yet

- A real Microsoft 365/SharePoint tenant and credentials — `sharePointClient.js`
  is a timed, stateful stand-in, not an actual SharePoint site.
- A real identity provider connected to this server — same gap as
  STORY-002/005, not specific to this story.
- Distinguishing "document not found" from "SharePoint unavailable" —
  `documentStore.js`'s retry wrapper does not distinguish a permanent
  not-found rejection from a transient one, so a missing document is
  retried needlessly and ultimately reported as `service_unavailable`
  rather than a clean 404. Not named in this story's acceptance criteria,
  but worth fixing before this goes further.
- Real SharePoint document-library features (versioning, permissions
  inherited from a real M365 tenant, search) — out of scope for the three
  criteria as written.

## Confidence

**55%** that this story is complete and correct as a demonstration of the
three named behaviors — availability, encrypted document access gated to
authorized employees, and usage-analytics collection are all real, tested
directly and over real HTTP, reusing STORY-002/003/005/007's existing
work rather than duplicating it. Lower than most other stories in this
build because the gap between this stand-in and REQ-010's actual target
(a real Microsoft 365 SharePoint tenant, redesigned) is larger than most
other stories' external-system gaps — this proves the three criteria's
behavior, not that NTMWD's real portal has been built. Confidence would
rise significantly with real M365/SharePoint access and credentials.
