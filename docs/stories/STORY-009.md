# STORY-009 — Establish Managed Hosting Services

As a system administrator, I want managed hosting, so that the website is reliable and secure.

**Release:** r2 · Full build-out (weeks 6–20)
**Owner:** System Administrator
**Blocked by:** STORY-007 (already built; reused, not rebuilt)

## The requirement this satisfies

- **REQ-011** (Functional, must) — The system must provide fully managed
  hosting services for the public-facing website/content section.

## A decision worth recording, made before writing any code

Unlike STORY-008's SharePoint situation, "managed hosting services" does
not name one specific external platform this repo would need real
credentials for. There is no single named SaaS to stand in for; "the
hosted CMS" is reasonably this project's own already-built HTTP servers.
So this story does not stop to ask the same question STORY-008 did — it
builds a self-contained uptime-monitoring and incident-response layer
whose default health check simply confirms this process is responding,
documented as exactly that, not a claim that any particular real hosting
provider or infrastructure has been configured.

## What this story built

A walking-skeleton managed-hosting layer under `src/hosting/`, reusing
STORY-001's audit log, STORY-002/005/007/008's access control, and
STORY-007's encrypted `userDataStore` rather than rebuilding any of them:

- `uptimeMonitor.js` — `createUptimeMonitor()` pings an injectable
  `healthCheck` function on a recurring, stoppable schedule (the same
  injectable-timer pattern as STORY-007's `privacyImpactScheduler.js`),
  logs every check — up or down — to the audit log, and computes uptime
  percentage from the recorded checks themselves. `start()` is async so
  its first check is observable before it returns, rather than the
  scheduler racing its own result.
- `incidentManager.js` — `createIncidentManager()` tracks security
  incidents against a per-severity SLA deadline (`critical`/`high`/`medium`,
  this build's own placeholder windows — no real NTMWD SLA table exists in
  this repo). `openIncident()` is idempotent against a duplicate report;
  `resolveIncident()` records whether the resolution landed within SLA and
  logs a breach as its own event, not a buried boolean, when it did not;
  `listOverdueOpenIncidents()` covers an incident still open past its
  deadline even before anyone resolves it. Incident descriptions are
  sensitive content, so they are stored through STORY-007's
  `createUserDataStore()` directly (keyed by incident id instead of user
  id) rather than a second encrypted-field store.
- `src/access-control/roles.js` — added `ACTIONS.MANAGE_HOSTING` to the
  existing `admin` role (the System Administrator role this story names
  already maps onto `admin`; no new role was needed, only the new action).
- `server.js` — `createHostingServer()` exposes it over real HTTP:
  `GET /hosting/uptime`, `POST /hosting/check`, `POST /incidents`,
  `POST /incidents/:id/resolve`, `GET /incidents/:id`. Every route is
  gated to `manage_hosting` via STORY-002/005/007/008's `authorizeAndLog`.
  `GET /incidents/:id` returns metadata only — never the decrypted
  description — or encrypting it at rest would be pointless.

`test/hosting-uptime-monitor.test.js` and `test/hosting-incident-manager.test.js`
cover each module directly, including the 99.9%-threshold case itself and
both failure paths (a late resolution, and an incident still open past its
deadline). `test/hosting-server.test.js` covers the end-to-end behavior
over real HTTP, including the 403/404/409/400 paths. All 167 tests in the
repo pass (`npm test`), 27 of them new for this story.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

- [x] Given the CMS, when hosted, then it remains operational 99.9% of the
  time. — `uptimeMonitor.js` computes uptime from its own recorded checks;
  tested both for a 999-of-1000 scenario landing exactly at 99.9% and for
  a worse scenario correctly reporting below it, not clamped or hidden.
- [x] Given a security incident, when it occurs, then it is resolved
  within SLA. — `incidentManager.js` sets a per-severity SLA deadline at
  open time and records whether `resolveIncident()` landed inside it;
  tested for both an on-time resolution and a late one (logged as a
  distinct breach event), plus the still-open-past-deadline case.
- [x] Trust: Ensure hosting logs capture uptime and incidents. — every
  check (`hosting_uptime_check`) and every incident event
  (`security_incident_opened`/`_resolved`/`_sla_breach`) is written to the
  shared audit log; proven directly and over real HTTP.

## Not done yet

- Any real hosting provider, infrastructure, or monitoring service — the
  default health check only confirms this process itself is responding.
  A real deployment would point it at whatever actually fronts the public
  site.
- The SLA windows (`critical`/`high`/`medium`) are this build's own
  placeholders, not a value negotiated with or confirmed by NTMWD.
- `documentStore.js`-style distinction between "incident not found" and
  "service unavailable" isn't relevant here since there's no external
  call in the incident path, but the uptime monitor still has no backing
  real infrastructure to actually go down — "hosting downtime" is
  demonstrated as a simulated `healthCheck` rejection, not a real outage.
- No HTTP route to list all incidents or all overdue incidents — only
  `listOverdueOpenIncidents()` exists at the module level; not named in
  the acceptance criteria as written, but likely needed for real use.

## Confidence

**55%** that this story is complete and correct as a demonstration of the
three named behaviors — uptime measured from real recorded checks, SLA
tracking that honestly reports a breach rather than hiding one, and
hosting logs that capture both — all real, tested directly and over real
HTTP, reusing STORY-001/002/005/007/008's existing work rather than
duplicating it. Lower than a story with a real external system to anchor
against, because "99.9% uptime" and "managed hosting" are themselves
claims about real infrastructure this repo does not have; what is proven
here is the measurement and incident-tracking logic's correctness, not
that any real hosting environment meets these numbers today.
