'use strict';

const { createAuditLog } = require('../consolidation/auditLog');

// Wraps a cache so every get/set is written to the audit log (Trust
// criterion), reusing STORY-001's createAuditLog rather than a second
// logging mechanism, the same choice STORY-002/003/013 made.
function createAuditedCache(cache, auditLog = createAuditLog()) {
  function get(key) {
    const value = cache.get(key);
    auditLog.record({ operation: 'cache_get', key, outcome: value === undefined ? 'miss' : 'hit' });
    return value;
  }

  function set(key, value) {
    cache.set(key, value);
    auditLog.record({ operation: 'cache_set', key, outcome: 'stored' });
  }

  return { get, set, stats: cache.stats, auditLog };
}

module.exports = { createAuditedCache };
