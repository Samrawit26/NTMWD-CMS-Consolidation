# NTMWD CMS Consolidation — Requirements

A comprehensive SaaS CMS to consolidate NTMWD's websites, enhance performance, and ensure security compliance.

This is the source of truth for what you are building. Your Claude Code prompts
point here. If you sharpen a requirement, edit it — your version is the real one.

| Kind | Meaning |
|---|---|
| Functional | something the system does |
| Safety | a guardrail, with a check that enforces it |
| Reliability | how it behaves when something fails |
| Constraint | a technology or vendor you must use — context, not a task |

## Content Management

### REQ-002 — Functional · must

The system must support role-based access control for content creators and editors.

Fulfilled by: STORY-002

### REQ-012 — Functional · must

The system must allow the NTMWD team to build dynamic, media-rich pages without developer intervention, using a flexible, drag-and-drop component library.

Fulfilled by: STORY-014

## Continuity of Operations

### REQ-014 — Safety · must

The system must provide a disaster recovery plan addressing recovery efforts for the proposed system and data.

Fulfilled by: STORY-015

## Data Ownership

### REQ-016 — Safety · must

The system must ensure data collected remains under the ownership of NTMWD and is available on request.

Fulfilled by: STORY-016

## Data Sanitization

### REQ-017 — Safety · must

The system must return all sensitive information received from NTMWD in a manner consistent with NTMWD policy on sanitization of information system media.

Fulfilled by: STORY-017

## Documentation

### REQ-015 — Non-functional · should

The system must provide user documentation for the information system that describes its use.

Fulfilled by: STORY-011

## Downtime Notification

### REQ-005 — Functional · must

The system must notify users of application downtime, both for planned maintenance and unexpected outages.

Fulfilled by: STORY-006

## Employee Communications Portal

### REQ-010 — Functional · must

The system must redesign and implement the NTMWD Internal Portal on Microsoft 365 SharePoint.

Fulfilled by: STORY-008

## Hosting Services

### REQ-011 — Functional · must

The system must provide fully managed hosting services for the public-facing website/content section.

Fulfilled by: STORY-009

## Identification and Authentication

### REQ-009 — Functional · must

The system must include identification and authentication mechanisms that integrate with NTMWD's existing network technologies.

Fulfilled by: STORY-013

## Performance Optimization

### REQ-004 — Functional · must

The system must incorporate performance optimization techniques such as caching strategies, image optimization, and site speed enhancements.

Fulfilled by: STORY-004

## Privacy Protections

### REQ-008 — Safety · must

The system must implement privacy protections including data encryption and user consent management.

Fulfilled by: STORY-007

## Remote Management

### REQ-006 — Functional · must

The system must support remote access for management purposes.

Fulfilled by: STORY-005

## Security Compliance

### REQ-007 — Safety · must

The system must adhere to security requirements outlined in the scope of work, including FIPS 140-2 for encryption.

Fulfilled by: STORY-003

### REQ-013 — Safety · must

The system must comply with all requirements of NIST SP 800-53 for a moderate impact system.

Fulfilled by: STORY-003

### REQ-018 — Safety · must

The system must have clearly defined MFA support, admin access, audit logging, and security incident response.

Fulfilled by: STORY-010

## Website Consolidation

### REQ-001 — Functional · must

The system must consolidate NTMWD's two current websites into a single domain (ntmwd.com) while retaining district subdomains.

Fulfilled by: STORY-001

### REQ-003 — Functional · must

The system must provide tools to migrate existing content from the two current websites into the new consolidated site.

Fulfilled by: STORY-012
