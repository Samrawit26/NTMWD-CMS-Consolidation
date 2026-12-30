'use strict';

const http = require('node:http');
const { createUptimeMonitor } = require('./uptimeMonitor');
const { createIncidentManager, UnknownIncidentError, IncidentAlreadyResolvedError } = require('./incidentManager');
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

// There is no single named external hosting platform this story must call
// out to (the gap STORY-008 hit with SharePoint) -- "the hosted CMS" is
// this project's own already-built servers, so the default health check
// simply confirms this process is still responding. A real deployment
// would point this at whatever is actually fronting the public site.
async function defaultHealthCheck() {
  return true;
}

// A walking-skeleton managed-hosting layer over real HTTP:
// GET  /hosting/uptime       -- uptime percentage computed from recorded checks (criterion 1)
// POST /hosting/check        -- run one check on demand (lets a caller/test exercise criterion 1 over HTTP)
// POST /incidents            -- open a security incident, SLA deadline set by severity (criterion 2)
// POST /incidents/:id/resolve -- resolve it; a late resolution is reported, not hidden (criterion 2)
// GET  /incidents/:id        -- incident metadata only -- never the decrypted description over
//                                this route, or encrypting it at rest would be pointless
// Every route is gated to the manage_hosting action (admin role), reusing
// STORY-002/005/007/008's authorizeAndLog rather than a parallel check.
// Every check and every incident event is already captured in the audit
// log by uptimeMonitor/incidentManager themselves (criterion 3).
function createHostingServer({
  auditLog = createAuditLog(),
  uptimeMonitor = createUptimeMonitor({ healthCheck: defaultHealthCheck, auditLog }),
  incidentManager = createIncidentManager({ auditLog }),
} = {}) {
  const server = http.createServer(async (req, res) => {
    const role = req.headers['x-user-role'];

    function authorized() {
      return authorizeAndLog({ role, action: ACTIONS.MANAGE_HOSTING, auditLog, context: { path: req.url } });
    }

    function forbidden() {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden');
    }

    if (req.method === 'GET' && req.url === '/hosting/uptime') {
      if (!authorized()) return forbidden();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        uptimePercentage: uptimeMonitor.getUptimePercentage(),
        checksRecorded: uptimeMonitor.getChecks().length,
      }));
      return;
    }

    if (req.method === 'POST' && req.url === '/hosting/check') {
      if (!authorized()) return forbidden();
      const up = await uptimeMonitor.runCheck();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ up, uptimePercentage: uptimeMonitor.getUptimePercentage() }));
      return;
    }

    if (req.method === 'POST' && req.url === '/incidents') {
      if (!authorized()) return forbidden();
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }
      try {
        const incident = incidentManager.openIncident(payload);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(incident));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request', error: err.message }));
      }
      return;
    }

    if (req.method === 'POST' && req.url.endsWith('/resolve') && req.url.startsWith('/incidents/')) {
      if (!authorized()) return forbidden();
      const incidentId = decodeURIComponent(req.url.slice('/incidents/'.length, -'/resolve'.length));
      try {
        const incident = incidentManager.resolveIncident(incidentId);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(incident));
      } catch (err) {
        if (err instanceof UnknownIncidentError) {
          res.writeHead(404, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'not_found' }));
        } else if (err instanceof IncidentAlreadyResolvedError) {
          res.writeHead(409, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'already_resolved' }));
        } else {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'invalid_request', error: err.message }));
        }
      }
      return;
    }

    if (req.method === 'GET' && req.url.startsWith('/incidents/')) {
      if (!authorized()) return forbidden();
      const incidentId = decodeURIComponent(req.url.slice('/incidents/'.length));
      const incident = incidentManager.getIncident(incidentId);
      if (!incident) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'not_found' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(incident));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });
  server.auditLog = auditLog;
  server.uptimeMonitor = uptimeMonitor;
  server.incidentManager = incidentManager;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.HOSTING_PORT) || 3007;
  createHostingServer().listen(port, () => {
    console.log(`Hosting server listening on port ${port}`);
  });
}

module.exports = { createHostingServer };
