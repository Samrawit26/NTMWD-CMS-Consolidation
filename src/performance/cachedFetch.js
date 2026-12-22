'use strict';

// Every external call gets an explicit timeout and capped retries -- no
// unbounded waits (CLAUDE.md), the same pattern STORY-013's
// identityProvider.js uses for its external call.
class BackendTimeoutError extends Error {}
class BackendUnavailableError extends Error {}

function createCachedFetcher({ cache, backend, timeoutMs = 2000, maxRetries = 2, auditLog } = {}) {
  if (!cache || typeof cache.get !== 'function' || typeof cache.set !== 'function') {
    throw new TypeError('createCachedFetcher requires a cache with get/set');
  }
  if (!backend || typeof backend.fetchFromBackend !== 'function') {
    throw new TypeError('createCachedFetcher requires a backend with fetchFromBackend');
  }

  function callWithTimeout(key, options) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new BackendTimeoutError(`backend did not respond within ${timeoutMs}ms for "${key}"`));
      }, timeoutMs);

      Promise.resolve()
        .then(() => backend.fetchFromBackend(key, options))
        .then((result) => {
          clearTimeout(timer);
          resolve(result);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  // Performance enhancement (criterion: a repeated request for the same
  // resource is served from cache, not recomputed): a cache hit returns
  // immediately, skipping the backend call -- and every miss, like every
  // hit, still goes through the audited cache, so the trail is complete
  // either way.
  async function fetch(key, options = {}) {
    const startedAt = Date.now();
    const cached = cache.get(key);
    if (cached !== undefined) {
      const elapsedMs = Date.now() - startedAt;
      // Trust criterion: a performance metric logged for the "after" side
      // of the enhancement (served from cache) -- the "before" side is the
      // backend branch below, logged the same way on the first request for
      // the same key.
      if (auditLog) auditLog.record({ operation: 'performance_metric', key, servedFrom: 'cache', elapsedMs });
      return { ...cached, servedFrom: 'cache', elapsedMs };
    }

    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const result = await callWithTimeout(key, options);
        cache.set(key, result);
        const elapsedMs = Date.now() - startedAt;
        if (auditLog) auditLog.record({ operation: 'performance_metric', key, servedFrom: 'backend', elapsedMs });
        return { ...result, servedFrom: 'backend', elapsedMs };
      } catch (err) {
        // A timeout means the backend is slow/unreachable -- retrying
        // immediately would just stack up more unbounded waits, so it is
        // not retried, the same call STORY-013 made for the identity
        // provider.
        if (err instanceof BackendTimeoutError) throw err;
        lastError = err;
      }
    }
    throw new BackendUnavailableError(
      `backend unavailable after ${maxRetries + 1} attempts for "${key}": ${lastError.message}`,
    );
  }

  return { fetch };
}

module.exports = { createCachedFetcher, BackendTimeoutError, BackendUnavailableError };
