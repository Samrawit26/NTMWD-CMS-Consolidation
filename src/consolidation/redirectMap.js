'use strict';

const { TARGET_DOMAIN, LEGACY_SITES } = require('./domains');

// Builds a lookup from every legacy hostname (bare domain and each of its
// district subdomains) to the single hostname it must redirect to on
// targetDomain. District subdomains are retained, not flattened (REQ-001).
function buildRedirectMap(legacySites = LEGACY_SITES, targetDomain = TARGET_DOMAIN) {
  const map = new Map();
  for (const site of legacySites) {
    map.set(site.domain, targetDomain);
    for (const sub of site.subdomains) {
      map.set(`${sub}.${site.domain}`, `${sub}.${targetDomain}`);
    }
  }
  return map;
}

module.exports = { buildRedirectMap };
