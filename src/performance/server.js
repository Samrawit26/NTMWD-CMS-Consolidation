'use strict';

const http = require('node:http');
const { createCache } = require('./cache');
const { createAuditedCache } = require('./auditedCache');
const { createCachedFetcher, BackendTimeoutError, BackendUnavailableError } = require('./cachedFetch');
const { fetchFromBackend } = require('./backend');
const { createAuditedImageOptimizer } = require('./auditedImageOptimizer');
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

// A walking-skeleton performance endpoint over real HTTP:
// GET  /resource/:key           -- cached, timeout/retry-wrapped backend fetch
// POST /images/optimize         -- audited image downsample
function createPerformanceServer({
  auditLog = createAuditLog(),
  fetcher = createCachedFetcher({
    cache: createAuditedCache(createCache(), auditLog),
    backend: { fetchFromBackend },
    auditLog,
  }),
  imageOptimizer = createAuditedImageOptimizer(auditLog),
} = {}) {
  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url.startsWith('/resource/')) {
      const key = decodeURIComponent(req.url.slice('/resource/'.length));
      try {
        const result = await fetcher.fetch(key);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        if (err instanceof BackendTimeoutError) {
          res.writeHead(504, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'timeout' }));
        } else if (err instanceof BackendUnavailableError) {
          res.writeHead(503, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'service_unavailable' }));
        } else {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ outcome: 'error' }));
        }
      }
      return;
    }

    if (req.method === 'POST' && req.url === '/images/optimize') {
      let payload;
      try {
        payload = await readJsonBody(req);
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_request' }));
        return;
      }

      try {
        const { width, height, pixels, scale } = payload;
        const result = imageOptimizer.optimize({ width, height, pixels }, { scale });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ outcome: 'invalid_image', error: err.message }));
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });
  server.auditLog = auditLog;
  return server;
}

if (require.main === module) {
  const port = Number(process.env.PERFORMANCE_PORT) || 3003;
  createPerformanceServer().listen(port, () => {
    console.log(`Performance server listening on port ${port}`);
  });
}

module.exports = { createPerformanceServer };
