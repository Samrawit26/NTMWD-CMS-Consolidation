'use strict';

const http = require('node:http');
const { authorizeAndLog } = require('./authorize');
const { ACTIONS } = require('./roles');
const { createAuditLog } = require('../consolidation/auditLog');

// A walking-skeleton CMS content endpoint guarded by role-based access
// control. There is no real identity provider yet, so the caller's role is
// read from the x-user-role header -- a stand-in documented as a
// limitation, not a real authentication mechanism. Reuses the audit-log
// module built for STORY-001 rather than inventing a second one.
function createAccessControlServer(auditLog = createAuditLog()) {
  const server = http.createServer((req, res) => {
    const role = req.headers['x-user-role'];
    const action = req.method === 'GET' ? ACTIONS.VIEW_CONTENT : ACTIONS.EDIT_CONTENT;

    const granted = authorizeAndLog({
      role,
      action,
      auditLog,
      context: { path: req.url, method: req.method },
    });

    if (granted) {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end(action === ACTIONS.EDIT_CONTENT ? 'Content updated' : 'Content');
      return;
    }

    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
  });
  server.auditLog = auditLog;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.ACCESS_CONTROL_PORT) || 3001;
  createAccessControlServer().listen(port, () => {
    console.log(`Access-control server listening on port ${port}`);
  });
}

module.exports = { createAccessControlServer };
