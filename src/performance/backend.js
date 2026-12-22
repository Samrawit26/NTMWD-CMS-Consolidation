'use strict';

// Stand-in for NTMWD's real content backend (a CMS datastore or origin
// server) -- this environment has no credentials or network access to it,
// the same gap STORY-001/002/013 hit for their own external systems. A
// real backend client can be swapped in for `fetchFromBackend` later
// without changing anything in cachedFetch.js.
//
// `delayMs` simulates real network/database latency so the cache's speed
// benefit (criterion: a cached response is returned without recomputing
// it) is something a test can actually measure, not just assert.
function fetchFromBackend(key, { delayMs = 50, fail = false } = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (fail) {
        reject(new Error(`backend failed to produce a value for "${key}"`));
        return;
      }
      resolve({ key, value: `content-for-${key}`, fetchedAt: new Date().toISOString() });
    }, delayMs);
  });
}

module.exports = { fetchFromBackend };
