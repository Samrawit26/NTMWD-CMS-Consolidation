'use strict';

const { createAuditLog } = require('../consolidation/auditLog');
const { createUserDataStore } = require('../privacy/userDataStore');

// Acceptance criterion 2 ("security incidents are resolved within SLA") and
// the "security incidents not resolved" failure path. These SLA windows are
// this build's own placeholder values -- no real NTMWD SLA table exists in
// this repo -- documented here, not silently assumed as fact.
const DEFAULT_SLA_MS_BY_SEVERITY = {
  critical: 4 * 60 * 60 * 1000,
  high: 24 * 60 * 60 * 1000,
  medium: 72 * 60 * 60 * 1000,
};

class UnknownIncidentError extends Error {}
class IncidentAlreadyResolvedError extends Error {}

// Incident descriptions are sensitive content -- the same kind of data
// STORY-007's userDataStore exists to protect -- so it is reused directly
// here (keyed by incidentId instead of userId) rather than building a
// second encrypted-field store.
function createIncidentManager({
  auditLog = createAuditLog(),
  dataStore = createUserDataStore(),
  slaMsBySeverity = DEFAULT_SLA_MS_BY_SEVERITY,
  now = () => Date.now(),
} = {}) {
  const incidents = new Map();

  function openIncident({ incidentId, description, severity }) {
    if (!incidentId || !description || !severity) {
      throw new TypeError('openIncident requires incidentId, description and severity');
    }
    const slaMs = slaMsBySeverity[severity];
    if (slaMs === undefined) {
      throw new TypeError(`openIncident received an unknown severity: ${severity}`);
    }

    // Idempotent: re-opening an id already on file returns the existing
    // record rather than duplicating or resetting its SLA clock.
    if (incidents.has(incidentId)) {
      return { ...incidents.get(incidentId) };
    }

    const openedAt = now();
    const record = {
      incidentId,
      severity,
      openedAt,
      slaDeadlineAt: openedAt + slaMs,
      resolvedAt: null,
      withinSla: null,
    };
    incidents.set(incidentId, record);
    dataStore.put(incidentId, 'description', description);
    auditLog.record({ kind: 'security_incident_opened', incidentId, severity, openedAt });
    return { ...record };
  }

  function resolveIncident(incidentId) {
    const record = incidents.get(incidentId);
    if (!record) throw new UnknownIncidentError(`no open incident on file: ${incidentId}`);
    if (record.resolvedAt !== null) throw new IncidentAlreadyResolvedError(incidentId);

    const resolvedAt = now();
    const withinSla = resolvedAt <= record.slaDeadlineAt;
    record.resolvedAt = resolvedAt;
    record.withinSla = withinSla;

    auditLog.record({ kind: 'security_incident_resolved', incidentId, resolvedAt, withinSla });
    // The failure path gets its own logged event, not just a buried boolean
    // on the resolved entry -- so an SLA miss is visible, not hidden.
    if (!withinSla) {
      auditLog.record({ kind: 'security_incident_sla_breach', incidentId, resolvedAt, slaDeadlineAt: record.slaDeadlineAt });
    }
    return { ...record };
  }

  function getIncident(incidentId) {
    const record = incidents.get(incidentId);
    return record ? { ...record } : undefined;
  }

  function getDescription(incidentId) {
    if (!incidents.has(incidentId)) return undefined;
    return dataStore.get(incidentId, 'description');
  }

  // The other half of "not resolved": an incident still open past its own
  // SLA deadline, independent of whether resolveIncident() is ever called.
  function listOverdueOpenIncidents() {
    const nowMs = now();
    return Array.from(incidents.values())
      .filter((r) => r.resolvedAt === null && nowMs > r.slaDeadlineAt)
      .map((r) => ({ ...r }));
  }

  return { openIncident, resolveIncident, getIncident, getDescription, listOverdueOpenIncidents };
}

module.exports = {
  createIncidentManager,
  UnknownIncidentError,
  IncidentAlreadyResolvedError,
  DEFAULT_SLA_MS_BY_SEVERITY,
};
