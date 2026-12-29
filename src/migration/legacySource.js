'use strict';

// Stand-in for the two current NTMWD websites' databases -- this environment
// has no credentials or network access to either, the same kind of gap
// STORY-004's backend.js hit for the real content backend and STORY-013's
// identityProvider.js hit for a real LDAP/SSO system. A real database client
// can be swapped in for `fetchLegacyPage` later without changing the
// migration logic that calls it.
//
// `delayMs` simulates real network/database latency so a migration's
// timeout-and-retry handling (REQ: database connection failure) is
// something a test can actually exercise, not just assert.
function fetchLegacyPage(siteId, pageId, { delayMs = 20, fail = false } = {}) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (fail) {
        reject(new Error(`legacy site "${siteId}" refused the connection for page "${pageId}"`));
        return;
      }
      resolve({
        siteId,
        pageId,
        title: `Page ${pageId} from ${siteId}`,
        body: `Legacy content body for ${pageId} on ${siteId}.`,
        format: 'html',
        fetchedAt: new Date().toISOString(),
      });
    }, delayMs);
  });
}

module.exports = { fetchLegacyPage };
