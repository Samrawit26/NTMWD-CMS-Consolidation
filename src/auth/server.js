'use strict';

const http = require('node:http');
const { authenticateAndLog } = require('./authenticate');
const { createIdentityProvider } = require('./identityProvider');
const { verifyCredentials } = require('./credentialStore');
const { createAuditLog } = require('../consolidation/auditLog');

const STATUS_BY_OUTCOME = {
  authenticated: 200,
  invalid_credentials: 401,
  timeout: 504,
  service_unavailable: 503,
  error: 500,
};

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

// A walking-skeleton login endpoint: POST /login {username, password} over
// real HTTP, backed by the timeout/retry-wrapped identity provider and the
// audit-logged authenticate() from this story.
function createAuthServer({
  auditLog = createAuditLog(),
  provider = createIdentityProvider({ verify: verifyCredentials }),
} = {}) {
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'POST' || req.url !== '/login') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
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

    const { username, password } = payload;
    const { outcome } = await authenticateAndLog({ username, password, provider, auditLog });
    const status = STATUS_BY_OUTCOME[outcome] || 500;

    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ outcome }));
  });
  server.auditLog = auditLog;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.AUTH_PORT) || 3002;
  createAuthServer().listen(port, () => {
    console.log(`Auth server listening on port ${port}`);
  });
}

module.exports = { createAuthServer };
