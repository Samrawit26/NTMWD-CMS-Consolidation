'use strict';

// Every external call gets an explicit timeout and capped retries (CLAUDE.md).
// `send` stands in for a real call to an email provider (e.g. NTMWD's SMTP
// relay or a transactional-email API); this wrapper is what makes that call
// safe regardless of what backs `send` (mirrors identityProvider.js).
class EmailTimeoutError extends Error {}
class EmailServiceUnavailableError extends Error {}

function createEmailSender({ send, timeoutMs = 2000, maxRetries = 2 } = {}) {
  if (typeof send !== 'function') {
    throw new TypeError('createEmailSender requires a send(message) function');
  }

  function callWithTimeout(message) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new EmailTimeoutError(`email provider did not respond within ${timeoutMs}ms`));
      }, timeoutMs);

      Promise.resolve()
        .then(() => send(message))
        .then((result) => {
          clearTimeout(timer);
          resolve(result);
        })
        .catch((err) => {
          clearTimeout(timer);
          reject(err);
        });
    });
  }

  // A timeout leaves it unknown whether the provider already sent the
  // email -- retrying would risk a double-send, so a timeout is not
  // retried. A non-timeout failure (connection refused, etc.) happens
  // before anything is sent, so it is safe to retry, capped.
  async function sendEmail(message) {
    let lastError;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      try {
        await callWithTimeout(message);
        return { sent: true };
      } catch (err) {
        if (err instanceof EmailTimeoutError) throw err;
        lastError = err;
      }
    }
    throw new EmailServiceUnavailableError(
      `email provider unavailable after ${maxRetries + 1} attempts: ${lastError.message}`,
    );
  }

  return { sendEmail };
}

module.exports = { createEmailSender, EmailTimeoutError, EmailServiceUnavailableError };
