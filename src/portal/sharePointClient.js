'use strict';

// Stand-in for the real Microsoft 365 SharePoint API -- this environment
// has no M365/SharePoint tenant, credentials, or network access to one,
// the same kind of gap STORY-004's backend.js and STORY-012's
// legacySource.js hit for their own external systems. A real SharePoint
// client (e.g. Microsoft Graph) can be swapped in for these three
// functions later without changing the portal logic that calls them.
// Stateful (an in-memory document library) so a get after an upload
// returns what was actually uploaded, the same as a real document store.
function createSharePointClient() {
  const library = new Map();

  // `delayMs` simulates real network latency so the timeout/retry handling
  // built on top of these calls (the "portal not accessible" and
  // "document upload failures" failure paths) is something a test can
  // actually exercise, not just assert.
  function checkAvailability({ delayMs = 10, fail = false } = {}) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (fail) {
          reject(new Error('SharePoint site is not reachable'));
          return;
        }
        resolve({ available: true, checkedAt: new Date().toISOString() });
      }, delayMs);
    });
  }

  function uploadDocument(docId, content, { delayMs = 20, fail = false } = {}) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (fail) {
          reject(new Error(`SharePoint rejected the upload for document "${docId}"`));
          return;
        }
        library.set(docId, content);
        resolve({ docId, uploadedAt: new Date().toISOString() });
      }, delayMs);
    });
  }

  function getDocument(docId, { delayMs = 10, fail = false } = {}) {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (fail) {
          reject(new Error(`SharePoint could not retrieve document "${docId}"`));
          return;
        }
        if (!library.has(docId)) {
          reject(new Error(`document "${docId}" was not found in SharePoint`));
          return;
        }
        resolve({ docId, content: library.get(docId) });
      }, delayMs);
    });
  }

  return { checkAvailability, uploadDocument, getDocument };
}

module.exports = { createSharePointClient };
