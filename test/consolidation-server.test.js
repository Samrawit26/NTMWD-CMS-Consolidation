'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createRedirectServer } = require('../src/consolidation/server');
const { createConsolidator } = require('../src/consolidation/consolidate');
const { createAuditLog } = require('../src/consolidation/auditLog');

// Starts the server on an OS-assigned free port and returns its address,
// so the test sends a real HTTP request over a real socket.
function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server.address()));
  });
}

function close(server) {
  return new Promise((resolve) => server.close(resolve));
}

function request(address, hostHeader) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        host: address.address,
        port: address.port,
        path: '/',
        headers: { Host: hostHeader },
      },
      (res) => {
        res.resume();
        res.on('end', () => resolve(res));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

test('a real HTTP request for a known subdomain gets a real 301 redirect', async () => {
  const server = createRedirectServer();
  const address = await listen(server);
  try {
    const res = await request(address, 'wylie.ntmwd-public.example');
    assert.equal(res.statusCode, 301);
    assert.equal(res.headers.location, 'https://wylie.ntmwd.com');
  } finally {
    await close(server);
  }
});

test('a real HTTP request with a port in the Host header still matches', async () => {
  const server = createRedirectServer();
  const address = await listen(server);
  try {
    const res = await request(address, `wylie.ntmwd-public.example:${address.port}`);
    assert.equal(res.statusCode, 301);
    assert.equal(res.headers.location, 'https://wylie.ntmwd.com');
  } finally {
    await close(server);
  }
});

test('a real HTTP request for an unmapped host gets a real 404, and it is audited', async () => {
  const consolidator = createConsolidator({ auditLog: createAuditLog() });
  const server = createRedirectServer(consolidator);
  const address = await listen(server);
  try {
    const res = await request(address, 'unknown-town.ntmwd-public.example');
    assert.equal(res.statusCode, 404);

    const entries = consolidator.auditLog.all();
    const missEntry = entries.find((e) => e.hostname === 'unknown-town.ntmwd-public.example');
    assert.ok(missEntry, 'the miss over real HTTP must still be captured in the audit log');
  } finally {
    await close(server);
  }
});
