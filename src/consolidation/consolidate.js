'use strict';

const { buildRedirectMap } = require('./redirectMap');
const { createAuditLog } = require('./auditLog');

// Resolves what a request to `hostname` should do once consolidation is
// live. Every redirect decision -- including a miss -- is written to the
// audit log, so the audit trail covers the consolidation process even for
// hosts that don't redirect (the "subdomain not redirecting" failure path).
function createConsolidator({ legacySites, targetDomain, auditLog = createAuditLog() } = {}) {
  const redirectMap = buildRedirectMap(legacySites, targetDomain);

  function resolve(hostname) {
    const redirectTo = redirectMap.get(hostname);
    if (redirectTo) {
      auditLog.record({ hostname, outcome: 'redirected', redirectTo });
      return { redirected: true, status: 301, location: `https://${redirectTo}` };
    }
    auditLog.record({ hostname, outcome: 'not_mapped' });
    return { redirected: false, status: 404, location: null };
  }

  return { resolve, auditLog, redirectMap };
}

module.exports = { createConsolidator };
