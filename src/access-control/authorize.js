'use strict';

const { ROLE_PERMISSIONS } = require('./roles');

// Pure permission check: does `role` have permission to perform `action`?
// An unrecognized role is always denied -- "incorrect role assignments"
// must fail closed, not fall back to some default access level.
function authorize(role, action) {
  const permissions = ROLE_PERMISSIONS[role];
  if (!permissions) return false;
  return permissions.includes(action);
}

// Wraps authorize() with an audit-log entry for every attempt, granted or
// denied, so "access logs capture all access attempts" holds for both
// outcomes, not just successes.
function authorizeAndLog({ role, action, auditLog, context = {} }) {
  const granted = authorize(role, action);
  auditLog.record({
    kind: 'access_attempt',
    role: role || null,
    action,
    granted,
    ...context,
  });
  return granted;
}

module.exports = { authorize, authorizeAndLog };
