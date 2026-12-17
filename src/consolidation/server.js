'use strict';

const http = require('node:http');
const { createConsolidator } = require('./consolidate');

// Strips an optional ":port" suffix from a Host header value, since the
// redirect map is keyed on bare hostnames.
function stripPort(host) {
  return (host || '').split(':')[0];
}

// Wraps the consolidation logic in a real HTTP server: a request's Host
// header decides whether it gets a 301 redirect into the single domain or a
// 404, proving "when a subdomain is accessed, it redirects" against actual
// HTTP requests rather than a direct function call.
function createRedirectServer(consolidator = createConsolidator()) {
  return http.createServer((req, res) => {
    const hostname = stripPort(req.headers.host);
    const result = consolidator.resolve(hostname);

    if (result.redirected) {
      res.writeHead(result.status, { Location: result.location });
      res.end();
      return;
    }

    res.writeHead(result.status, { 'Content-Type': 'text/plain' });
    res.end('Not Found');
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  createRedirectServer().listen(port, () => {
    console.log(`Consolidation redirect server listening on port ${port}`);
  });
}

module.exports = { createRedirectServer, stripPort };
