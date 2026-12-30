'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createUptimeMonitor } = require('../src/hosting/uptimeMonitor');
const { createAuditLog } = require('../src/consolidation/auditLog');

// Same fake-timer shape as STORY-007's privacyImpactScheduler test, with
// tick() returning the callback's promise so a test can await a single
// scheduled check before asserting on it.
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
  const tick = () => (callback ? callback() : Promise.resolve());
  return { setIntervalFn, clearIntervalFn, tick, wasCleared: () => cleared };
}

test('happy path: every check succeeding reports 100% uptime', async () => {
  const monitor = createUptimeMonitor({
    healthCheck: async () => 'ok',
    auditLog: createAuditLog(),
  });

  await monitor.runCheck();
  await monitor.runCheck();
  await monitor.runCheck();

  assert.equal(monitor.getUptimePercentage(), 100);
  assert.equal(monitor.getChecks().length, 3);
});

test('criterion 1: 999 successes out of 1000 checks reports exactly 99.9% uptime', async () => {
  let callCount = 0;
  const monitor = createUptimeMonitor({
    healthCheck: async () => {
      callCount += 1;
      if (callCount === 500) throw new Error('one simulated outage');
    },
    auditLog: createAuditLog(),
  });

  for (let i = 0; i < 1000; i += 1) await monitor.runCheck();

  assert.equal(monitor.getUptimePercentage(), 99.9);
});

test('failure path: hosting downtime below the 99.9% target is reported honestly, not hidden', async () => {
  let callCount = 0;
  const monitor = createUptimeMonitor({
    healthCheck: async () => {
      callCount += 1;
      if (callCount % 10 === 0) throw new Error('simulated outage');
    },
    auditLog: createAuditLog(),
  });

  for (let i = 0; i < 100; i += 1) await monitor.runCheck();

  const uptime = monitor.getUptimePercentage();
  assert.equal(uptime, 90);
  assert.ok(uptime < 99.9); // the shortfall is visible, not clamped or suppressed
});

test('with no checks yet, uptime percentage is null rather than a misleading 0 or 100', () => {
  const monitor = createUptimeMonitor({ healthCheck: async () => 'ok' });
  assert.equal(monitor.getUptimePercentage(), null);
});

test('happy path: start() runs a check immediately, then again on every scheduled tick', async () => {
  const timer = createFakeTimer();
  const monitor = createUptimeMonitor({
    healthCheck: async () => 'ok',
    auditLog: createAuditLog(),
    setIntervalFn: timer.setIntervalFn,
    clearIntervalFn: timer.clearIntervalFn,
  });

  await monitor.start();
  assert.equal(monitor.getChecks().length, 1); // the immediate check

  await timer.tick();
  await timer.tick();
  assert.equal(monitor.getChecks().length, 3);
});

test('happy path: starting an already-running monitor does not stack a second timer', async () => {
  const timer = createFakeTimer();
  let setIntervalCalls = 0;
  const countingSetInterval = (...args) => {
    setIntervalCalls += 1;
    return timer.setIntervalFn(...args);
  };
  const monitor = createUptimeMonitor({
    healthCheck: async () => 'ok',
    setIntervalFn: countingSetInterval,
    clearIntervalFn: timer.clearIntervalFn,
  });

  await monitor.start();
  await monitor.start();
  await monitor.start();

  assert.equal(setIntervalCalls, 1);
  assert.equal(monitor.getChecks().length, 1); // still just the one immediate check
});

test('trust: stop() clears the timer so no further checks run after it', async () => {
  const timer = createFakeTimer();
  const monitor = createUptimeMonitor({
    healthCheck: async () => 'ok',
    setIntervalFn: timer.setIntervalFn,
    clearIntervalFn: timer.clearIntervalFn,
  });

  await monitor.start();
  monitor.stop();
  assert.ok(timer.wasCleared());

  await timer.tick(); // a tick arriving after stop() is a no-op
  assert.equal(monitor.getChecks().length, 1);
});

test('trust: hosting logs capture both up and down checks', async () => {
  const auditLog = createAuditLog();
  let fail = false;
  const monitor = createUptimeMonitor({
    healthCheck: async () => {
      if (fail) throw new Error('down');
    },
    auditLog,
  });

  await monitor.runCheck();
  fail = true;
  await monitor.runCheck();

  const entries = auditLog.all().filter((e) => e.kind === 'hosting_uptime_check');
  assert.equal(entries.length, 2);
  assert.equal(entries[0].up, true);
  assert.equal(entries[1].up, false);
  for (const entry of entries) {
    assert.ok(entry.checkedAt);
    assert.ok(entry.recordedAt);
  }
});

test('rejects a missing healthCheck rather than silently monitoring nothing', () => {
  assert.throws(() => createUptimeMonitor({}), TypeError);
});
