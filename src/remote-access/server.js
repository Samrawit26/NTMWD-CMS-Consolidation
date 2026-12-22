'use strict';

const http = require('node:http');
const { authorizeAndLog } = require('../access-control/authorize');
const { ACTIONS } = require('../access-control/roles');
const { createAuditLog } = require('../consolidation/auditLog');

// STORY-005 (REQ-006): "remote" is scoped here as no IP/origin restriction
// -- the server binds all interfaces and the only gate is role, same
// x-user-role stand-in STORY-002's access-control server uses (still no
// real identity provider wired to a role claim). Reuses authorizeAndLog and
// createAuditLog rather than building parallel access-control/logging.
function createRemoteAccessServer(auditLog = createAuditLog()) {
  const server = http.createServer((req, res) => {
    // A dropped/reset connection must not crash the process and must not
    // go unlogged -- "remote access logs capture all access attempts"
    // covers failed attempts, not just clean ones.
    req.on('error', (err) => {
      auditLog.record({
        kind: 'access_attempt',
        action: ACTIONS.REMOTE_MANAGE,
        role: req.headers['x-user-role'] || null,
        granted: false,
        outcome: 'connection_failed',
        error: err.message,
      });
      res.destroy();
    });

    if (req.method !== 'GET' || req.url !== '/manage/status') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }

    const role = req.headers['x-user-role'];
    const granted = authorizeAndLog({
      role,
      action: ACTIONS.REMOTE_MANAGE,
      auditLog,
      context: {
        path: req.url,
        origin: req.headers['x-forwarded-for'] || req.socket.remoteAddress || null,
      },
    });

    if (granted) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ manageable: true }));
      return;
    }

    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
  });

  // A malformed request fails before a `req` object even exists for the
  // handler above to see -- Node routes that case through the server's own
  // 'clientError' event instead. Logging it here too is what makes "all
  // access attempts" genuinely all of them, not just the well-formed ones.
  server.on('clientError', (err, socket) => {
    auditLog.record({
      kind: 'access_attempt',
      action: ACTIONS.REMOTE_MANAGE,
      role: null,
      granted: false,
      outcome: 'connection_failed',
      error: err.message,
    });
    if (socket.writable) {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    }
  });

  server.auditLog = auditLog;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.REMOTE_ACCESS_PORT) || 3003;
  createRemoteAccessServer().listen(port, '0.0.0.0', () => {
    console.log(`Remote-access server listening on port ${port}`);
  });
}

module.exports = { createRemoteAccessServer };
