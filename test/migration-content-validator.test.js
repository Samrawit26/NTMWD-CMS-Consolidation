'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { validateContent, ContentFormatError } = require('../src/migration/contentValidator');

function validPage(overrides = {}) {
  return {
    siteId: 'site-a',
    pageId: 'home',
    title: 'Home',
    body: 'Welcome to the site.',
    format: 'html',
    ...overrides,
  };
}

test('happy path: a well-formed legacy page passes validation unchanged', () => {
  const page = validPage();
  assert.deepEqual(validateContent(page), page);
});

test('happy path: markdown and text are also supported formats', () => {
  assert.doesNotThrow(() => validateContent(validPage({ format: 'markdown' })));
  assert.doesNotThrow(() => validateContent(validPage({ format: 'text' })));
});

test('failure path: an unsupported content format is rejected with a clear message', () => {
  assert.throws(
    () => validateContent(validPage({ format: 'binary' })),
    (err) => err instanceof ContentFormatError && /format "binary"/.test(err.message),
  );
});

test('failure path: a missing required field is rejected, not silently accepted', () => {
  const { siteId, ...missingSiteId } = validPage();
  assert.throws(() => validateContent(missingSiteId), ContentFormatError);

  const { body, ...missingBody } = validPage();
  assert.throws(() => validateContent(missingBody), ContentFormatError);
});

test('failure path: a non-object input is rejected, not crashed on', () => {
  assert.throws(() => validateContent(null), ContentFormatError);
  assert.throws(() => validateContent('not an object'), ContentFormatError);
});
