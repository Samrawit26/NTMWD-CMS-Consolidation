'use strict';

// In-memory on-site notification board (acceptance criterion 2): what users
// see when an unexpected outage occurs. A real deployment would persist and
// push these; this walking skeleton keeps them in memory so the posting
// logic and the audit trail can be tested together without a database
// (mirrors consolidation/auditLog.js).
function createOnsiteBoard() {
  const posted = new Map(); // eventId -> notification

  return {
    // Idempotent: re-posting the same eventId returns the existing
    // notification instead of creating a duplicate (CLAUDE.md: no side
    // effect may double-create on retry).
    post(eventId, notification) {
      if (posted.has(eventId)) {
        return { notification: posted.get(eventId), duplicate: true };
      }
      const stored = { ...notification, eventId, postedAt: new Date().toISOString() };
      posted.set(eventId, stored);
      return { notification: stored, duplicate: false };
    },
    active() {
      return Array.from(posted.values());
    },
  };
}

module.exports = { createOnsiteBoard };
