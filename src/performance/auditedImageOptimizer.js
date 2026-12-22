'use strict';

const { optimizeImage } = require('./imageOptimizer');
const { createAuditLog } = require('../consolidation/auditLog');

// Wraps optimizeImage so every attempt, success or failure, lands in the
// audit log (Trust criterion) -- success and failure alike, the same rule
// STORY-003's auditedEncryption.js follows for its own operation.
function createAuditedImageOptimizer(auditLog = createAuditLog()) {
  function optimize(image, options) {
    try {
      const result = optimizeImage(image, options);
      auditLog.record({
        operation: 'image_optimize',
        outcome: 'success',
        originalBytes: result.originalBytes,
        savedBytes: result.savedBytes,
      });
      return result;
    } catch (err) {
      auditLog.record({ operation: 'image_optimize', outcome: 'failure', error: err.message });
      throw err;
    }
  }

  return { optimize, auditLog };
}

module.exports = { createAuditedImageOptimizer };
