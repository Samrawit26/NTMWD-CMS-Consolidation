'use strict';

// Consolidation target: every legacy NTMWD site collapses onto this single
// domain (REQ-001).
const TARGET_DOMAIN = 'ntmwd.com';

// The two websites NTMWD currently runs, each with its own district
// subdomains. These are placeholder hostnames pending the real list from
// NTMWD -- see docs/stories/STORY-001.md "Assumptions".
const LEGACY_SITES = [
  {
    domain: 'ntmwd-public.example',
    subdomains: ['wylie', 'sachse', 'princeton'],
  },
  {
    domain: 'ntmwd-district.example',
    subdomains: ['melissa', 'anna'],
  },
];

module.exports = { TARGET_DOMAIN, LEGACY_SITES };
