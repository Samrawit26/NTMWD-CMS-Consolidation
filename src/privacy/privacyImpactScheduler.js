'use strict';

const { runPrivacyImpactAssessment } = require('./privacyImpactAssessment');

// Trust criterion ("privacy impact assessments are conducted regularly"):
// runs an assessment immediately on start(), then again every intervalMs,
// until stop() is called. The timer functions are injectable so a test can
// control time directly rather than waiting on a real clock -- the same
// approach STORY-004/006/013 use for a bounded wait, applied here to a
// recurring schedule instead.
function createPrivacyImpactScheduler({
  auditLog,
  intervalMs = 24 * 60 * 60 * 1000, // daily, by default
  runAssessment = runPrivacyImpactAssessment,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
} = {}) {
  if (!auditLog || typeof auditLog.record !== 'function') {
    throw new TypeError('createPrivacyImpactScheduler requires an auditLog with record');
  }

  let timer = null;
  let runCount = 0;

  function runOnce() {
    runCount += 1;
    return runAssessment(auditLog);
  }

  // Idempotent: starting an already-running schedule does not stack a
  // second timer, the same no-double-create guarantee every other story's
  // side effects give.
  function start() {
    if (timer) return;
    runOnce();
    timer = setIntervalFn(() => runOnce(), intervalMs);
  }

  function stop() {
    if (timer) {
      clearIntervalFn(timer);
      timer = null;
    }
  }

  function getRunCount() {
    return runCount;
  }

  return { start, stop, getRunCount };
}

module.exports = { createPrivacyImpactScheduler };
