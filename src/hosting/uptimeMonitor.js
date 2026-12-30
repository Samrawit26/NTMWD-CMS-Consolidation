'use strict';

const { createAuditLog } = require('../consolidation/auditLog');

// Acceptance criterion 1 ("the CMS remains operational 99.9% of the time")
// and the "hosting downtime" failure path: pings a health-check target on a
// recurring, stoppable schedule (same injectable-timer pattern as STORY-007's
// privacyImpactScheduler.js) and records every check -- up or down -- to the
// audit log (criterion 3, "hosting logs capture uptime"). Uptime is computed
// from the recorded checks themselves, never asserted separately from them.
function createUptimeMonitor({
  healthCheck,
  auditLog = createAuditLog(),
  intervalMs = 60000,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
} = {}) {
  if (typeof healthCheck !== 'function') {
    throw new TypeError('createUptimeMonitor requires a healthCheck function');
  }

  let timer = null;
  const checks = [];

  async function runCheck() {
    let up;
    try {
      await healthCheck();
      up = true;
    } catch {
      up = false;
    }
    const checkedAt = new Date().toISOString();
    checks.push({ up, checkedAt });
    auditLog.record({ kind: 'hosting_uptime_check', up, checkedAt });
    return up;
  }

  async function start() {
    if (timer) return; // idempotent: does not stack a second timer
    await runCheck();
    timer = setIntervalFn(() => runCheck(), intervalMs);
  }

  function stop() {
    if (timer) {
      clearIntervalFn(timer);
      timer = null;
    }
  }

  function getUptimePercentage() {
    if (checks.length === 0) return null;
    const upCount = checks.filter((c) => c.up).length;
    return (upCount / checks.length) * 100;
  }

  function getChecks() {
    return checks.slice();
  }

  return { start, stop, runCheck, getUptimePercentage, getChecks };
}

module.exports = { createUptimeMonitor };
