'use strict';

const { AuthTimeoutError, AuthServiceUnavailableError } = require('./identityProvider');

// Wraps provider.authenticate() with an audit-log entry for every login
// attempt, successful or not, with a timestamp and user ID -- so "all
// authentication attempts are logged with timestamps and user IDs" holds
// for every outcome (mirrors authorizeAndLog from STORY-002). Reuses
// createAuditLog from STORY-001 rather than building a second logger.
async function authenticateAndLog({ username, password, provider, auditLog }) {
  let outcome;
  let granted = false;
  try {
    const result = await provider.authenticate(username, password);
    granted = Boolean(result.authenticated);
    outcome = granted ? 'authenticated' : 'invalid_credentials';
  } catch (err) {
    outcome = err instanceof AuthTimeoutError
      ? 'timeout'
      : err instanceof AuthServiceUnavailableError
        ? 'service_unavailable'
        : 'error';
  }

  auditLog.record({
    kind: 'authentication_attempt',
    userId: username || null,
    granted,
    outcome,
  });

  return { outcome, granted };
}

module.exports = { authenticateAndLog };
