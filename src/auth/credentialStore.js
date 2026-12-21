'use strict';

const crypto = require('node:crypto');

// Stand-in for NTMWD's real LDAP/SSO directory (REQ-009). This build has no
// credentials or network access to NTMWD's actual identity provider, so a
// small in-memory demo user store plays that role for the walking skeleton
// -- the same stand-in pattern STORY-002 used for roles via x-user-role.
// Nothing here is a real NTMWD credential; passwords are demo fixtures only,
// and only their hash is ever compared.
function hash(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const DEMO_USERS = new Map([
  ['admin', hash('demo-admin-pass')],
  ['content.manager', hash('demo-manager-pass')],
]);

function verifyCredentials(username, password) {
  if (!username || !password) return false;
  const expected = DEMO_USERS.get(username);
  if (!expected) return false;
  return hash(password) === expected;
}

module.exports = { verifyCredentials, DEMO_USERS };
