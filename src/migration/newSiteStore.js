'use strict';

// Target store for migrated content -- a stand-in for the new consolidated
// CMS's real datastore, the same kind of placeholder as legacySource.js.
// Keyed by siteId+pageId so writing the same page twice (e.g. a migration
// retried after a connection failure) stores it once, not as a duplicate:
// the "data loss during migration" failure path is really a risk of
// duplicate or partial writes on retry, and this store is idempotent
// against it -- the same key always overwrites in place, the store never
// grows from re-migrating a page it already has.
function createNewSiteStore() {
  const store = new Map();

  function keyFor(siteId, pageId) {
    return `${siteId}::${pageId}`;
  }

  function put(content) {
    const key = keyFor(content.siteId, content.pageId);
    const alreadyMigrated = store.has(key);
    store.set(key, { ...content, migratedAt: new Date().toISOString() });
    return { key, alreadyMigrated };
  }

  function get(siteId, pageId) {
    return store.get(keyFor(siteId, pageId));
  }

  function all() {
    return Array.from(store.values());
  }

  function size() {
    return store.size;
  }

  return { put, get, all, size };
}

module.exports = { createNewSiteStore };
