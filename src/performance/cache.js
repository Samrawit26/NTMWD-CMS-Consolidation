'use strict';

// A caching strategy (acceptance criterion 1): TTL-based in-memory cache.
// An expired entry is treated as a miss and removed on read, so a stale
// value is never served and re-reading it twice does not leave two
// different answers lying around (idempotent).
function createCache({ ttlMs = 60000 } = {}) {
  const store = new Map();
  let hits = 0;
  let misses = 0;

  function get(key) {
    const entry = store.get(key);
    if (!entry) {
      misses += 1;
      return undefined;
    }
    if (Date.now() >= entry.expiresAt) {
      store.delete(key);
      misses += 1;
      return undefined;
    }
    hits += 1;
    return entry.value;
  }

  function set(key, value) {
    store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  function stats() {
    return { hits, misses, size: store.size };
  }

  return { get, set, stats };
}

module.exports = { createCache };
