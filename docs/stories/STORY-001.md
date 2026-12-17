# STORY-001 · Consolidate NTMWD Websites into Single Domain

**As a** website administrator, **I want** to consolidate NTMWD's websites into a single domain,
**so that** users have a unified experience.

## Done means

- Given the two current websites, when I initiate the consolidation process, then the websites
  are consolidated into ntmwd.com.
- Given a subdomain, when accessed, then it redirects correctly to the new domain.
- Trust: Ensure audit logs capture the consolidation process.

## What this story built

A walking-skeleton redirect mechanism under `src/consolidation/`:

- `domains.js` — the two legacy sites and their district subdomains, plus the single target
  domain (`ntmwd.com`).
- `redirectMap.js` — builds a lookup from every legacy hostname (bare domain and each district
  subdomain) to its single-domain equivalent. Subdomains are retained, not flattened (REQ-001).
- `auditLog.js` — an append-only, timestamped log of every resolution.
- `consolidate.js` — `createConsolidator()` ties the two together: `resolve(hostname)` returns a
  301 redirect for a mapped hostname or a 404 for an unmapped one, logging either outcome.
- `server.js` — `createRedirectServer()` wraps that logic in a real `http` server: it reads the
  incoming request's `Host` header and writes back a real 301 (with `Location`) or 404, so the
  redirect happens over actual HTTP traffic, not just a direct function call.

`test/consolidation.test.js` covers the happy path (bare-domain and subdomain redirects, with the
subdomain retained in the new hostname) and the "subdomain not redirecting" failure path (an
unmapped hostname returns 404 and the miss is still captured in the audit log).
`test/consolidation-server.test.js` starts `createRedirectServer()` on a real socket and sends it
real HTTP requests (including one with a port in the `Host` header), asserting on the actual
response status and `Location` header. All 7 tests pass (`npm test`).

### A decision worth recording: placeholder domains, not real ones

`domains.js` uses illustrative legacy hostnames (`ntmwd-public.example`, `ntmwd-district.example`)
because this build does not have NTMWD's real current website domains or district subdomain list,
and has no credentials or access to NTMWD's domain registrar, DNS, or hosting — registering or
redirecting a real domain is outside what this environment can do. The project owner confirmed
that for this stage, the tested redirect mechanism demonstrated against representative placeholder
domains satisfies the acceptance criteria; swapping in the real domain list is future work, not a
blocker for this story.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

1. **Websites consolidated into ntmwd.com** — demonstrated by `resolve()` mapping every legacy
   hostname to its `ntmwd.com` equivalent; accepted at the walking-skeleton level per the decision
   above rather than against a real DNS cutover.
2. **Subdomain redirects correctly** — `wylie.ntmwd-public.example` → `wylie.ntmwd.com`, verified
   both as a direct function call and as a real HTTP response (301 + `Location` header) from
   `createRedirectServer()`; the subdomain is retained, not dropped, per REQ-001.
3. **Audit logs capture the consolidation process** — every call to `resolve()`, hit or miss, is
   recorded with a hostname, outcome, and timestamp; tested directly.

## Not done yet

- Real NTMWD domain/subdomain list — `domains.js` still holds placeholders.
- The "domain not reachable" and "data loss during migration" failure paths named in the story
  brief — only "subdomain not redirecting" has a test so far.
- Persistence for the audit log (currently in-memory only).
- Public reachability: `server.js` runs and is tested locally, but is not deployed anywhere a
  real NTMWD subdomain could actually point to — that needs real DNS and hosting access.

## Confidence

**70%** that this story is complete and correct as a demonstration of the consolidation
mechanism, now verified over real HTTP requests rather than only direct function calls; still not
a claim that NTMWD's real websites are consolidated, which would need the real domain list and
actual DNS/hosting access. Confidence would rise to ~90% with the real domain list plugged in and
the server deployed somewhere publicly reachable, and higher still once the two unaddressed
failure paths (domain not reachable, data loss during migration) have their own tests.
