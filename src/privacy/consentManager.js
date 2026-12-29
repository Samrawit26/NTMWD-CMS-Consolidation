'use strict';

const { createAuditLog } = require('../consolidation/auditLog');

// Acceptance criterion 2 (a user's consent is logged when a consent form is
// presented): every consent event is written to the audit log, reusing
// createAuditLog from STORY-001 rather than a sixth logging mechanism. A
// malformed submission is still logged -- as invalid, not dropped before
// it reaches the log -- so the "consent logs not capturing events" failure
// path cannot happen just because a bad request came in.
class ConsentFormError extends Error {}

function createConsentManager({ auditLog = createAuditLog() } = {}) {
  function recordConsent({ userId, formId, granted }) {
    if (typeof userId !== 'string' || userId.trim() === '') {
      auditLog.record({
        operation: 'consent_recorded', userId: userId ?? null, formId: formId ?? null,
        outcome: 'invalid_submission', error: 'userId is required',
      });
      throw new ConsentFormError('userId is required');
    }
    if (typeof formId !== 'string' || formId.trim() === '') {
      auditLog.record({
        operation: 'consent_recorded', userId, formId: formId ?? null,
        outcome: 'invalid_submission', error: 'formId is required',
      });
      throw new ConsentFormError('formId is required');
    }
    if (typeof granted !== 'boolean') {
      auditLog.record({
        operation: 'consent_recorded', userId, formId,
        outcome: 'invalid_submission', error: 'granted must be a boolean',
      });
      throw new ConsentFormError('granted must be a boolean');
    }

    auditLog.record({ operation: 'consent_recorded', userId, formId, granted, outcome: 'logged' });
    return { userId, formId, granted };
  }

  return { recordConsent, auditLog };
}

module.exports = { createConsentManager, ConsentFormError };
