# STORY-004 · Enhance Site Performance

**As a** website visitor, **I want** the site to respond quickly and efficiently,
**so that** I have a fast, reliable experience.

## Done means

`acceptance_criteria` for this story was empty in `.colaberry/plan.json` (every
r2 story starts that way; only r0 had been detailed so far). REQ-004 itself is
fully specified, so these three criteria are a direct Given/When/Then translation
of its own three named techniques — caching strategies, image optimization, and
site speed enhancements — the same mechanical move already used for every other
story's criteria, not new scope. Recorded here and in `plan.json` rather than
guessed silently; flag it if this reading is wrong.

- Given a repeated request for the same resource, when it is served again, then
  it is returned from cache without being recomputed, and is measurably faster
  than the first request.
- Given an image, when it is optimized, then a smaller version is produced
  without corrupting its content.
- Trust: Every caching and image-optimization operation is logged with
  timestamps.

## What this story built

A walking-skeleton performance layer under `src/performance/`:

- `cache.js` — a TTL-based in-memory cache (the caching strategy). A read past its
  TTL is deleted and counted as a miss, so a stale value is never served.
- `auditedCache.js` — wraps the cache so every get/set lands in the audit log,
  reusing `createAuditLog` from STORY-001 rather than a fourth logging mechanism.
- `backend.js` — `fetchFromBackend()`, a stand-in for NTMWD's real content
  backend with a simulated delay, the same kind of placeholder STORY-001 used
  for domains and STORY-013 used for the identity provider, since this build
  has no credentials or network access to NTMWD's actual CMS datastore.
- `cachedFetch.js` — `createCachedFetcher()` ties cache and backend together: a
  cache hit returns immediately without calling the backend again (the site-speed
  enhancement, made measurable); a miss calls the backend through an explicit
  timeout and a capped retry count, per CLAUDE.md, raising a timeout error
  (not retried) or a service-unavailable error (after capped retries) instead of
  hanging.
- `imageOptimizer.js` — `optimizeImage()`, a real nearest-neighbour downsample
  over a raw RGB pixel array. No image-codec library (sharp/libvips) is
  installed and this environment has no network access to add one, so the input
  format is a placeholder; the resize algorithm itself is real and verified
  directly against known pixel values.
- `auditedImageOptimizer.js` — wraps `optimizeImage()` so every attempt, success
  or failure, is logged.
- `server.js` — `createPerformanceServer()` exposes both over real HTTP:
  `GET /resource/:key` (cached fetch) and `POST /images/optimize` (image
  optimization), with 504/503 for a stalled/unavailable backend and 400 for a
  malformed image request.

`test/performance-cache.test.js` covers the happy path (second request served
from cache, measurably faster, backend not recalled), an expired entry treated
as a miss, a stalled backend timing out, a down backend failing after capped
retries, and every cache operation logged. `test/performance-image-optimizer.test.js`
covers a correct downscale with content preserved, a malformed image rejected,
an invalid scale rejected, and every attempt logged. `test/performance-server.test.js`
repeats the key cases as real HTTP requests against a real socket. All 53 tests
in the repo pass (`npm test`), 18 of them new for this story.

### A decision worth recording: `plan.json` had no acceptance criteria for this story

Every r0 story (STORY-001/002/003/013) had its three criteria pre-populated by
the platform; r2 stories, including this one, did not yet. Rather than leave
the story ungradable or invent scope beyond REQ-004, the three criteria above
were written as a direct restatement of REQ-004's own three named techniques
and added to `plan.json`, which is the same kind of plan fix CLAUDE.md asks the
architect to make when a requirement — here, a missing one — is wrong. This
hand edit means `plan.json` now stays as committed until it is next edited by
hand again; a future platform sync that would otherwise have supplied different
criteria will not land automatically.

### A decision worth recording: placeholder backend and image format, real algorithms

Same shape of gap as STORY-001 (placeholder domains) and STORY-013 (demo
credential store): `backend.js` simulates NTMWD's real content datastore, and
`imageOptimizer.js` works on a raw pixel array rather than a decoded photo,
because this environment cannot reach either real system. The caching logic,
the timeout/retry wrapper, and the downsample algorithm are all real and tested
directly; only the two external inputs they operate on are stand-ins.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

1. **A repeated request is served from cache, faster, without recomputing** —
   `createCachedFetcher().fetch()` returns a cache hit without calling
   `fetchFromBackend()` again, and the cached response's `elapsedMs` is lower
   than the backend response's; tested directly and over real HTTP.
2. **An optimized image is smaller, with content preserved** — `optimizeImage()`
   returns fewer pixels at the requested scale, verified against known source
   pixel values so a wrong index would be caught, not just a byte count.
3. **Every caching and image-optimization operation is logged with timestamps** —
   every `cache_get`, `cache_set`, and `image_optimize` event, success or
   failure, is recorded with a `recordedAt` timestamp; tested directly and over
   real HTTP.

## Not done yet

- A real NTMWD content backend — `backend.js` is a timed stand-in, not an actual
  CMS datastore or origin server.
- A real image codec (JPEG/PNG/WebP transcoding) — `imageOptimizer.js` resizes a
  raw pixel array, not a decoded photo; swapping in a real decoder/encoder is
  future work once one is available in this environment.
- Persistence for the performance audit log (in-memory only, same as every
  prior story's).
- Cache-stampede protection: two concurrent misses for the same key currently
  both call the backend rather than sharing one in-flight call.
- Any CDN/edge-caching layer; this is an application-level cache only.

## Confidence

**60%** that this story is complete and correct as a demonstration of the
caching and image-optimization mechanisms — both are real, tested directly and
over real HTTP, with the backend call protected by an explicit timeout and
capped retries per CLAUDE.md. Not a claim that NTMWD's real site is faster yet,
since that needs the real backend and a real image codec this environment
cannot reach. Confidence would rise with a real backend client and a real image
library plugged in, and with the acceptance criteria above confirmed by the
project owner rather than derived from REQ-004 unilaterally.
