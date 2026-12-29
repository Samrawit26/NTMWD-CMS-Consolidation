# STORY-012 — Migrate Existing Content to New Site

As a content manager, I want to migrate existing content from the two current websites into the new consolidated site, so that all information is centralized.

**Release:** r0 · Foundation (weeks 1–4)
**Owner:** Content Management Team
**Blocked by:** nothing — started now

## The requirement this satisfies

- **REQ-003** (Functional, must) — The system must provide tools to migrate existing content from the two current websites into the new consolidated site.

## What this story built

A walking-skeleton content-migration tool under `src/migration/`:

- `legacySource.js` — `fetchLegacyPage(siteId, pageId)`, a stand-in for the two
  current NTMWD websites' databases, the same kind of placeholder STORY-004's
  `backend.js` used for the real content backend and STORY-013's
  `identityProvider.js` used for a real LDAP/SSO system, since this build has
  no credentials or network access to either real legacy database. A real
  database client can be swapped in later without changing the migration
  logic that calls it.
- `contentValidator.js` — `validateContent()` checks a fetched page's shape
  (`siteId`, `pageId`, `title`, `body`, and a supported `format`) and throws a
  `ContentFormatError` with a specific message when it does not match — the
  "invalid content format" failure path.
- `newSiteStore.js` — `createNewSiteStore()`, a stand-in for the new
  consolidated CMS's real datastore, keyed by `siteId::pageId` so writing the
  same page twice overwrites it in place instead of creating a duplicate.
- `migrate.js` — `createMigrator().migratePage()` ties it together: fetches
  the legacy page through an explicit timeout and a capped retry count (per
  CLAUDE.md), validates its format, and writes it into the new-site store.
  Every attempt — migrated, re-migrated, invalid format, timeout, or
  service-unavailable — is logged with the user ID who ran it, reusing
  `createAuditLog` from STORY-001 rather than a fifth logging mechanism.
- `server.js` — `createMigrationServer()` exposes it over real HTTP:
  `POST /migrate`, with 400 for a malformed request or an invalid format, 504
  for a stalled legacy database, and 503 for one that is down after capped
  retries.

`test/migration-legacy-source.test.js`, `test/migration-content-validator.test.js`,
and `test/migration-new-site-store.test.js` cover each support module directly.
`test/migration-migrate.test.js` and `test/migration-server.test.js` cover the
end-to-end migration both directly and over real HTTP: the happy path, both
acceptance-criteria failure paths (invalid format, legacy-database connection
failure), a timeout, the idempotent-retry case, and the trust check. All 99
tests in the repo pass (`npm test`), 24 of them new for this story.

### A decision worth recording: idempotency is handled as "overwrite in place," not "skip"

"Data loss during migration" is listed as a failure path to handle, but the
real risk on a retry is not data loss so much as duplication or a
half-written record. `newSiteStore.put()` always writes under the same
`siteId::pageId` key, so re-migrating a page after a transient failure
(timeout, connection refused) replaces it with the latest fetch rather than
adding a second copy or leaving a stale one — the store's size never grows
from re-migrating a page it already has, which is what CLAUDE.md's
"running it twice must not double-create" rule calls for here.

### A decision worth recording: placeholder legacy databases, real validation and retry logic

Same shape of gap as every other story that reaches an external system in
this build (STORY-001's placeholder domains, STORY-004's placeholder
backend, STORY-013's demo credential store): `legacySource.js` simulates the
two legacy websites' databases because this environment cannot reach either
real one. The format validation, the timeout/retry wrapper, and the
idempotent write are all real and tested directly and over real HTTP; only
the external input they operate on is a stand-in.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

- [x] Given the existing content from two websites, when the migration tool
  is used, then the content is successfully migrated to the new site. —
  `migratePage()` fetches from either legacy site by `siteId` and writes the
  result into `newSiteStore`; tested for both `site-a` and `site-b`, directly
  and over real HTTP.
- [x] Given an invalid content format, when the migration tool is used, then
  an error message is displayed. — `validateContent()` throws a
  `ContentFormatError` naming the specific problem (e.g. an unsupported
  `format` value or a missing field); the HTTP server returns it as a 400
  with `outcome: 'invalid_format'` and the message.
- [x] Trust: All migrated content is logged with timestamps and user IDs. —
  every `content_migrate` audit entry carries the `userId` that ran the
  migration and a `recordedAt` timestamp, for the success and every failure
  outcome.

When every box above is ticked, stop and show the demo.

## Not done yet

- A real NTMWD legacy database connection — `legacySource.js` is a timed
  stand-in for both current websites, not an actual connection to either.
- A real new-site CMS datastore — `newSiteStore.js` is in-memory only, the
  same as every prior story's own store/cache.
- Persistence for the migration audit log (in-memory only).
- Bulk/batch migration — `migratePage()` migrates one page at a time; a
  real migration of two full sites would need a way to enumerate and queue
  every page, which this story does not build.
- Content-type-specific transformation (e.g. rewriting internal links
  between the two legacy sites' URL schemes into the new site's) — out of
  scope for this story's acceptance criteria as written.

## Confidence

**60%** that this story is complete and correct as a demonstration of the
migration mechanism — the validation, timeout/retry, and idempotent-write
logic are all real, tested directly and over real HTTP. Not a claim that
NTMWD's two real websites have been migrated yet, since that needs real
database connections to both this environment cannot reach, and does not
cover bulk/batch migration of an entire site's content. Confidence would
rise with a real legacy database client plugged in and a batch-migration
path built on top of `migratePage()`.
