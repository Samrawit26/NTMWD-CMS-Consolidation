'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createPrivacyImpactScheduler } = require('../src/privacy/privacyImpactScheduler');
const { createAuditLog } = require('../src/consolidation/auditLog');

// A fake timer that behaves like a real one: clearing it stops further
// ticks from firing, so a test can control "time" directly instead of
// waiting on a real clock.
function createFakeTimer() {
  let callback = null;
  let cleared = false;
  const setIntervalFn = (fn) => {
    callback = fn;
    return 'fake-timer-id';
  };
  const clearIntervalFn = (id) => {
    assert.equal(id, 'fake-timer-id');
    cleared = true;
    callback = null;
  };
  const tick = () => { if (callback) callback(); };
  return { setIntervalFn, clearIntervalFn, tick, wasCleared: () => cleared };
}

test('happy path: starting the schedule runs immediately, then again on every tick -- "regularly"', () => {
  const auditLog = createAuditLog();
  const timer = createFakeTimer();
  const scheduler = createPrivacyImpactScheduler({
    auditLog, setIntervalFn: timer.setIntervalFn, clearIntervalFn: timer.clearIntervalFn,
  });

  scheduler.start();
  assert.equal(scheduler.getRunCount(), 1); // the immediate run

  timer.tick();
  timer.tick();
  timer.tick();
  assert.equal(scheduler.getRunCount(), 4); // 1 immediate + 3 interval runs
});

test('happy path: starting an already-running schedule does not stack a second timer', () => {
  const auditLog = createAuditLog();
  let setIntervalCalls = 0;
  const timer = createFakeTimer();
  const countingSetInterval = (...args) => {
    setIntervalCalls += 1;
    return timer.setIntervalFn(...args);
  };
  const scheduler = createPrivacyImpactScheduler({
    auditLog, setIntervalFn: countingSetInterval, clearIntervalFn: timer.clearIntervalFn,
  });

  scheduler.start();
  scheduler.start();
  scheduler.start();

  assert.equal(setIntervalCalls, 1); // never grows from calling start() again
  assert.equal(scheduler.getRunCount(), 1); // still just the one immediate run, not three
});

test('trust: stop() clears the timer so no further assessments run after it', () => {
  const auditLog = createAuditLog();
  const timer = createFakeTimer();
  const scheduler = createPrivacyImpactScheduler({
    auditLog, setIntervalFn: timer.setIntervalFn, clearIntervalFn: timer.clearIntervalFn,
  });

  scheduler.start();
  scheduler.stop();
  assert.ok(timer.wasCleared());

  timer.tick(); // a tick arriving after stop() is a no-op, same as a real cleared interval
  assert.equal(scheduler.getRunCount(), 1);
});

test('trust: every scheduled run lands in the audit log, same as a single manual run', () => {
  const auditLog = createAuditLog();
  const timer = createFakeTimer();
  const scheduler = createPrivacyImpactScheduler({
    auditLog, setIntervalFn: timer.setIntervalFn, clearIntervalFn: timer.clearIntervalFn,
  });

  scheduler.start();
  timer.tick();

  const runEntries = auditLog.all().filter((e) => e.kind === 'privacy_impact_assessment_run');
  assert.equal(runEntries.length, 2);
  for (const entry of runEntries) assert.ok(entry.recordedAt);
});
