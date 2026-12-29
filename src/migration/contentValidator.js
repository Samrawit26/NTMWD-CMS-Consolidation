'use strict';

// Flags the "invalid content format" failure path before the migration tool
// ever tries to write a legacy page into the new site -- a malformed record
// is rejected with a clear error message, not silently dropped or half-written.
class ContentFormatError extends Error {}

const SUPPORTED_FORMATS = ['html', 'markdown', 'text'];

function validateContent(content) {
  if (!content || typeof content !== 'object') {
    throw new ContentFormatError('content must be an object');
  }
  if (typeof content.siteId !== 'string' || content.siteId.trim() === '') {
    throw new ContentFormatError('content.siteId must be a non-empty string');
  }
  if (typeof content.pageId !== 'string' || content.pageId.trim() === '') {
    throw new ContentFormatError('content.pageId must be a non-empty string');
  }
  if (typeof content.title !== 'string' || content.title.trim() === '') {
    throw new ContentFormatError('content.title must be a non-empty string');
  }
  if (typeof content.body !== 'string') {
    throw new ContentFormatError('content.body must be a string');
  }
  if (!SUPPORTED_FORMATS.includes(content.format)) {
    throw new ContentFormatError(
      `content.format "${content.format}" is not one of the supported formats: ${SUPPORTED_FORMATS.join(', ')}`,
    );
  }
  return content;
}

module.exports = { validateContent, ContentFormatError, SUPPORTED_FORMATS };
