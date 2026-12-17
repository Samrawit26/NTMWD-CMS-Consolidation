'use strict';

// Append-only in-memory audit trail for the consolidation process
// (acceptance criterion 3). A real deployment would persist this; this
// walking skeleton keeps it in memory so the redirect logic and the audit
// trail can be tested together without a database.
function createAuditLog() {
  const entries = [];
  return {
    record(event) {
      entries.push({ ...event, recordedAt: new Date().toISOString() });
    },
    all() {
      return entries.slice();
    },
  };
}

module.exports = { createAuditLog };
