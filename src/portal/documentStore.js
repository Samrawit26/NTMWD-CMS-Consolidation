'use strict';

const { generateKey, encrypt, decrypt } = require('../security/encryption');

// Every external call gets an explicit timeout and capped retries -- no
// unbounded waits (CLAUDE.md), the same pattern STORY-004/006/012/013
// use for their own external calls, applied here to the SharePoint
// stand-in.
class PortalTimeoutError extends Error {}
class PortalUnavailableError extends Error {}

function createDocumentStore({ client, key = generateKey(), timeoutMs = 2000, maxRetries = 2 } = {}) {
  if (!client || typeof client.uploadDocument !== 'function' || typeof client.getDocument !== 'function') {
    throw new TypeError('createDocumentStore requires a client with uploadDocument/getDocument');
  }

  function withTimeout(promiseFactory, label) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new PortalTimeoutError(`SharePoint did not respond within ${timeoutMs}ms for ${label}`));
      }, timeoutMs);

      Promise.resolve()
        .then(promiseFactory)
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

  async function withRetries(promiseFactory, label) {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        return await withTimeout(promiseFactory, label);
      } catch (err) {
        // A timeout means SharePoint is slow/unreachable -- retrying
        // immediately would just stack up more unbounded waits, so it is
        // not retried, the same call every other story's external call
        // makes.
        if (err instanceof PortalTimeoutError) throw err;
        lastError = err;
      }
    }
    throw new PortalUnavailableError(`SharePoint unavailable after ${maxRetries + 1} attempts for ${label}: ${lastError.message}`);
  }

  // The document is encrypted at rest (reusing STORY-003/007's encryption,
  // not a new crypto implementation) before it ever reaches the
  // SharePoint stand-in -- "accessible to authorized employees" does not
  // mean SharePoint itself has to be trusted with plaintext.
  async function uploadDocument(docId, content) {
    const ciphertext = encrypt(content, key);
    await withRetries(() => client.uploadDocument(docId, ciphertext), `upload of "${docId}"`);
    return { docId };
  }

  async function getDocument(docId) {
    const result = await withRetries(() => client.getDocument(docId), `retrieval of "${docId}"`);
    return { docId, content: decrypt(result.content, key) };
  }

  async function checkAvailability() {
    return withRetries(() => client.checkAvailability(), 'availability check');
  }

  return { uploadDocument, getDocument, checkAvailability };
}

module.exports = { createDocumentStore, PortalTimeoutError, PortalUnavailableError };
