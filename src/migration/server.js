'use strict';

const http = require('node:http');
const { createMigrator, MigrationTimeoutError, MigrationUnavailableError } = require('./migrate');
const { createNewSiteStore } = require('./newSiteStore');
const { ContentFormatError } = require('./contentValidator');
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

// A walking-skeleton migration endpoint over real HTTP:
// POST /migrate -- fetch one legacy page (timeout/retry-wrapped), validate
// its format, and write it idempotently into the new site's store.
function createMigrationServer({
  auditLog = createAuditLog(),
  store = createNewSiteStore(),
  migrator = createMigrator({ store, auditLog }),
} = {}) {
  const server = http.createServer(async (req, res) => {
    if (req.method === 'POST' && req.url === '/migrate') {
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }

      const { siteId, pageId, userId } = payload;
      if (!siteId || !pageId || !userId) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request', error: 'siteId, pageId, and userId are required' }));
        return;
      }

      try {
        const result = await migrator.migratePage({ siteId, pageId, userId });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        if (err instanceof ContentFormatError) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'invalid_format', error: err.message }));
        } else if (err instanceof MigrationTimeoutError) {
          res.writeHead(504, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'timeout' }));
        } else if (err instanceof MigrationUnavailableError) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'service_unavailable' }));
        } else {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'error' }));
        }
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });
  server.auditLog = auditLog;
  server.store = store;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.MIGRATION_PORT) || 3004;
  createMigrationServer().listen(port, () => {
    console.log(`Migration server listening on port ${port}`);
  });
}

module.exports = { createMigrationServer };
