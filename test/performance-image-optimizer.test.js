'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { optimizeImage } = require('../src/performance/imageOptimizer');
const { createAuditedImageOptimizer } = require('../src/performance/auditedImageOptimizer');

function createMemoryAuditLog() {
  const entries = [];
  return {
    record(event) {
      entries.push({ ...event, recordedAt: new Date().toISOString() });
    },
    all() {
      return entries.slice();
    },
  };
}

function solidImage(width, height) {
  return { width, height, pixels: new Array(width * height * 3).fill(128) };
}

test('happy path: optimizing an image produces a smaller artifact at the requested scale', () => {
  const image = solidImage(10, 10);
  const result = optimizeImage(image, { scale: 0.5 });

  assert.equal(result.width, 5);
  assert.equal(result.height, 5);
  assert.equal(result.pixels.length, 5 * 5 * 3);
  assert.ok(result.savedBytes > 0, 'expected the optimized image to be smaller than the original');
  assert.equal(result.savedBytes, result.originalBytes - result.optimizedBytes);
});

test('happy path: optimizing preserves pixel content rather than corrupting it', () => {
  const width = 4;
  const height = 1;
  // distinct pixels so a wrong index would visibly produce the wrong colour
  const pixels = [255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 0];
  const result = optimizeImage({ width, height, pixels }, { scale: 0.5 });
  assert.equal(result.width, 2);
  // first output pixel must come from one of the real source pixels, not garbage
  const [r, g, b] = result.pixels;
  assert.ok([[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0]].some(
    ([er, eg, eb]) => er === r && eg === g && eb === b,
  ));
});

test('failure path: a malformed image (wrong pixel count) is rejected, not silently corrupted', () => {
  assert.throws(() => optimizeImage({ width: 10, height: 10, pixels: [1, 2, 3] }), TypeError);
});

test('failure path: an invalid scale is rejected', () => {
  const image = solidImage(4, 4);
  assert.throws(() => optimizeImage(image, { scale: 0 }), RangeError);
  assert.throws(() => optimizeImage(image, { scale: 1.5 }), RangeError);
});

test('trust: every optimization attempt is logged, success and failure alike', () => {
  const auditLog = createMemoryAuditLog();
  const optimizer = createAuditedImageOptimizer(auditLog);

  optimizer.optimize(solidImage(4, 4), { scale: 0.5 });
  assert.throws(() => optimizer.optimize({ width: 4, height: 4, pixels: [] }));

  const entries = auditLog.all();
  assert.equal(entries.length, 2);
  assert.equal(entries[0].outcome, 'success');
  assert.equal(entries[1].outcome, 'failure');
  for (const entry of entries) assert.ok(entry.recordedAt);
});
