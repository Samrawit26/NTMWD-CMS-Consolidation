'use strict';

const { fetchLegacyPage } = require('./legacySource');
const { validateContent } = require('./contentValidator');
const { createAuditLog } = require('../consolidation/auditLog');

// Every external call gets an explicit timeout and capped retries -- no
// unbounded waits (CLAUDE.md), the same pattern STORY-004's cachedFetch.js
// and STORY-013's identityProvider.js use for their own external calls.
class MigrationTimeoutError extends Error {}
class MigrationUnavailableError extends Error {}

function createMigrator({
  store,
  fetchPage = fetchLegacyPage,
  timeoutMs = 2000,
  maxRetries = 2,
  auditLog = createAuditLog(),
} = {}) {
  if (!store || typeof store.put !== 'function') {
    throw new TypeError('createMigrator requires a store with put');
  }

  function fetchWithTimeout(siteId, pageId, options) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new MigrationTimeoutError(
          `legacy site "${siteId}" did not respond within ${timeoutMs}ms for page "${pageId}"`,
        ));
      }, timeoutMs);

      Promise.resolve()
        .then(() => fetchPage(siteId, pageId, options))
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

  // Trust criterion: every migration attempt is logged with a timestamp
  // (added by auditLog itself) and the user ID who ran it, success or
  // failure alike.
  async function migratePage({ siteId, pageId, userId, fetchOptions }) {
    let legacyContent;
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        legacyContent = await fetchWithTimeout(siteId, pageId, fetchOptions);
        break;
      } catch (err) {
        // A timeout means the legacy database is slow/unreachable --
        // retrying immediately would just stack up more unbounded waits,
        // so it is not retried, the same call STORY-004/013 made for their
        // own external systems.
        if (err instanceof MigrationTimeoutError) {
          auditLog.record({ operation: 'content_migrate', siteId, pageId, userId, outcome: 'timeout' });
          throw err;
        }
        lastError = err;
      }
    }

    if (legacyContent === undefined) {
      auditLog.record({ operation: 'content_migrate', siteId, pageId, userId, outcome: 'service_unavailable' });
      throw new MigrationUnavailableError(
        `legacy site "${siteId}" unavailable after ${maxRetries + 1} attempts for page "${pageId}": ${lastError.message}`,
      );
    }

    try {
      validateContent(legacyContent);
    } catch (err) {
      auditLog.record({ operation: 'content_migrate', siteId, pageId, userId, outcome: 'invalid_format', error: err.message });
      throw err;
    }

    // Idempotent: re-migrating a page already in the new-site store
    // overwrites it in place rather than creating a duplicate, so a retried
    // migration after a transient failure cannot lose or double-create data.
    const { alreadyMigrated } = store.put(legacyContent);
    auditLog.record({
      operation: 'content_migrate',
      siteId,
      pageId,
      userId,
      outcome: alreadyMigrated ? 're_migrated' : 'migrated',
    });

    return { siteId, pageId, alreadyMigrated };
  }

  return { migratePage, auditLog };
}

module.exports = { createMigrator, MigrationTimeoutError, MigrationUnavailableError };
