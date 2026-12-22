'use strict';

const http = require('node:http');
const { createDowntimeNotifier } = require('./downtimeNotifier');
const { createEmailSender } = require('./emailSender');
const { createOnsiteBoard } = require('./onsiteBoard');
const { createAuditLog } = require('../consolidation/auditLog');

const STATUS_BY_OUTCOME = {
  sent: 200,
  rejected: 422,
  partial_failure: 502,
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

// STORY-006 (REQ-005): a walking-skeleton downtime-notification endpoint --
// POST /notifications/maintenance for planned maintenance (email alerts),
// POST /notifications/outage for unexpected outages (on-site notices), and
// GET /notifications/onsite for what users currently see. Reuses
// createAuditLog from STORY-001 rather than building a second logger.
function createNotificationServer({
  auditLog = createAuditLog(),
  emailSender = createEmailSender({ send: async () => ({ delivered: true }) }),
  onsiteBoard = createOnsiteBoard(),
  notifier = createDowntimeNotifier({ emailSender, onsiteBoard, auditLog }),
} = {}) {
  const server = http.createServer(async (req, res) => {
    // A dropped/reset connection must not crash the process and must not
    // go unlogged -- "notification logs capture all alerts sent" covers
    // failed attempts, not just clean ones.
    req.on('error', (err) => {
      auditLog.record({
        kind: 'notification_rejected', channel: null, outcome: 'connection_failed', error: err.message,
      });
      res.destroy();
    });

    if (req.method === 'GET' && req.url === '/notifications/onsite') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ notifications: onsiteBoard.active() }));
      return;
    }

    if (req.method === 'POST' && req.url === '/notifications/maintenance') {
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }
      const result = await notifier.scheduleMaintenance(payload);
      const status = STATUS_BY_OUTCOME[result.outcome] || 500;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (req.method === 'POST' && req.url === '/notifications/outage') {
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }
      const result = notifier.reportOutage(payload);
      const status = STATUS_BY_OUTCOME[result.outcome] || 500;
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });

  // A malformed request fails before a `req` object even exists for the
  // handler above to see -- Node routes that case through the server's own
  // 'clientError' event instead (mirrors remote-access/server.js).
  server.on('clientError', (err, socket) => {
    auditLog.record({
      kind: 'notification_rejected', channel: null, outcome: 'connection_failed', error: err.message,
    });
    if (socket.writable) {
      socket.end('HTTP/1.1 400 Bad Request\r\n\r\n');
    }
  });

  server.auditLog = auditLog;
  server.onsiteBoard = onsiteBoard;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.NOTIFICATIONS_PORT) || 3004;
  createNotificationServer().listen(port, () => {
    console.log(`Notifications server listening on port ${port}`);
  });
}

module.exports = { createNotificationServer };
