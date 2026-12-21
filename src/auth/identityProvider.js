'use strict';

// Every external call gets an explicit timeout and capped retries -- no
// unbounded waits (CLAUDE.md). `verify` stands in for a real call to
// NTMWD's LDAP/SSO identity provider; this wrapper is what makes that call
// safe regardless of what backs `verify`.
class AuthTimeoutError extends Error {}
class AuthServiceUnavailableError extends Error {}

function createIdentityProvider({ verify, timeoutMs = 2000, maxRetries = 2 } = {}) {
  if (typeof verify !== 'function') {
    throw new TypeError('createIdentityProvider requires a verify(username, password) function');
  }

  function callWithTimeout(username, password) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new AuthTimeoutError(`identity provider did not respond within ${timeoutMs}ms`));
      }, timeoutMs);

      Promise.resolve()
        .then(() => verify(username, password))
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

  async function authenticate(username, password) {
    let lastError;
    // A timeout means the provider is slow/unreachable -- retrying
    // immediately would just stack up more unbounded waits, so it is not
    // retried. A non-timeout failure (connection refused, etc.) gets
    // capped retries, then surfaces as "unavailable" rather than hanging.
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        const valid = await callWithTimeout(username, password);
        return { authenticated: Boolean(valid) };
      } catch (err) {
        if (err instanceof AuthTimeoutError) throw err;
        lastError = err;
      }
    }
    throw new AuthServiceUnavailableError(
      `identity provider unavailable after ${maxRetries + 1} attempts: ${lastError.message}`,
    );
  }

  return { authenticate };
}

module.exports = { createIdentityProvider, AuthTimeoutError, AuthServiceUnavailableError };
