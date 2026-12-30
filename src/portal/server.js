'use strict';

const http = require('node:http');
const { createDocumentStore, PortalTimeoutError, PortalUnavailableError } = require('./documentStore');
const { createSharePointClient } = require('./sharePointClient');
const { createUsageAnalytics } = require('./usageAnalytics');
const { authorizeAndLog } = require('../access-control/authorize');
const { ACTIONS } = require('../access-control/roles');
const { createAuditLog } = require('../consolidation/auditLog');

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function writePortalError(res, err) {
  if (err instanceof PortalTimeoutError) {
    res.writeHead(504, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ outcome: 'timeout' }));
  } else if (err instanceof PortalUnavailableError) {
    res.writeHead(503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ outcome: 'service_unavailable' }));
  } else {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ outcome: 'error' }));
  }
}

// A walking-skeleton employee communications portal over real HTTP:
// GET  /portal/status       -- availability (criterion 1)
// POST /documents           -- upload, encrypted at rest (criterion 2)
// GET  /documents/:docId    -- retrieve, gated to authorized employees (criterion 2)
// Every route is gated to the access_portal action (admin or employee
// role), reusing STORY-002/005/007's authorizeAndLog rather than a
// parallel access check. Every successful access is also recorded as a
// usage-analytics event (criterion 3). There is no real identity provider
// wired in here yet (same gap STORY-002/005 already have), so the role
// header stands in for a user ID, same as those two stories.
function createPortalServer({
  auditLog = createAuditLog(),
  client = createSharePointClient(),
  documentStore = createDocumentStore({ client }),
  analytics = createUsageAnalytics({ auditLog }),
} = {}) {
  const server = http.createServer(async (req, res) => {
    const role = req.headers['x-user-role'];

    function authorized() {
      return authorizeAndLog({ role, action: ACTIONS.ACCESS_PORTAL, auditLog, context: { path: req.url } });
    }

    if (req.method === 'GET' && req.url === '/portal/status') {
      if (!authorized()) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }
      try {
        const result = await documentStore.checkAvailability();
        analytics.recordEvent({ userId: role, eventType: 'portal_view' });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        writePortalError(res, err);
      }
      return;
    }

    if (req.method === 'POST' && req.url === '/documents') {
      if (!authorized()) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }

      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }

      const { docId, content } = payload;
      if (!docId || content === undefined) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request', error: 'docId and content are required' }));
        return;
      }

      try {
        await documentStore.uploadDocument(docId, content);
        analytics.recordEvent({ userId: role, eventType: 'document_upload', docId });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ docId, uploaded: true }));
      } catch (err) {
        writePortalError(res, err);
      }
      return;
    }

    if (req.method === 'GET' && req.url.startsWith('/documents/')) {
      if (!authorized()) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }

      const docId = decodeURIComponent(req.url.slice('/documents/'.length));
      if (!docId) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }

      try {
        const result = await documentStore.getDocument(docId);
        analytics.recordEvent({ userId: role, eventType: 'document_view', docId });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        writePortalError(res, err);
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });
  server.auditLog = auditLog;
  server.documentStore = documentStore;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PORTAL_PORT) || 3006;
  createPortalServer().listen(port, () => {
    console.log(`Portal server listening on port ${port}`);
  });
}

module.exports = { createPortalServer };
