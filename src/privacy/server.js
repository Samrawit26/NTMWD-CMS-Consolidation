'use strict';

const http = require('node:http');
const { createUserDataStore } = require('./userDataStore');
const { createConsentManager, ConsentFormError } = require('./consentManager');
const { runPrivacyImpactAssessment } = require('./privacyImpactAssessment');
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

// A walking-skeleton privacy endpoint over real HTTP:
// POST /consent                       -- log a consent decision
// POST /user-data                     -- store a value, encrypted at rest
// GET  /user-data/:userId/:field      -- read it back, decrypted
// POST /privacy-assessment/run        -- run the privacy impact checklist,
//                                         gated to manage_privacy (admin or
//                                         privacy_officer), reusing
//                                         STORY-002/005's authorizeAndLog
//                                         rather than a parallel gate.
function createPrivacyServer({
  auditLog = createAuditLog(),
  userDataStore = createUserDataStore(),
  consentManager = createConsentManager({ auditLog }),
} = {}) {
  const server = http.createServer(async (req, res) => {
    if (req.method === 'POST' && req.url === '/consent') {
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }

      try {
        const result = consentManager.recordConsent(payload);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        if (err instanceof ConsentFormError) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'invalid_submission', error: err.message }));
        } else {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'error' }));
        }
      }
      return;
    }

    if (req.method === 'POST' && req.url === '/user-data') {
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }

      const { userId, field, value } = payload;
      if (!userId || !field || value === undefined) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request', error: 'userId, field, and value are required' }));
        return;
      }

      userDataStore.put(userId, field, value);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ stored: true, userId, field }));
      return;
    }

    if (req.method === 'GET' && req.url.startsWith('/user-data/')) {
      const parts = req.url.slice('/user-data/'.length).split('/').map(decodeURIComponent);
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }
      const [userId, field] = parts;

      if (!userDataStore.has(userId, field)) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'not_found' }));
        return;
      }

      try {
        const value = userDataStore.get(userId, field);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ userId, field, value }));
      } catch {
        // A tampered/corrupted record fails the decrypt auth-tag check --
        // the "data breach" failure path -- surfaced clearly, not as a
        // silently wrong value.
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'data_integrity_error' }));
      }
      return;
    }

    if (req.method === 'POST' && req.url === '/privacy-assessment/run') {
      const role = req.headers['x-user-role'];
      const granted = authorizeAndLog({
        role,
        action: ACTIONS.MANAGE_PRIVACY,
        auditLog,
        context: { path: req.url },
      });

      if (!granted) {
        res.writeHead(403, { 'Content-Type': 'text/plain' });
        res.end('Forbidden');
        return;
      }

      const result = runPrivacyImpactAssessment(auditLog);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });
  server.auditLog = auditLog;
  server.userDataStore = userDataStore;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PRIVACY_PORT) || 3005;
  createPrivacyServer().listen(port, () => {
    console.log(`Privacy server listening on port ${port}`);
  });
}

module.exports = { createPrivacyServer };
