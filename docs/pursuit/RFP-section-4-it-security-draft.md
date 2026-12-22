# RFP No. 27-025-P — Section 4: IT Security Design and Support (DRAFT)

**Status: draft for Ali's review. Not final.** As in Section 3, technical claims are
grounded in the working reference implementation in this repository; company-wide
practices, certifications, named vendors, and track record are bracketed for your
team — none of that is something this session can know or should invent, especially
for a signed government proposal.

---

### Addressing website security during design and development

Security is built in at three layers, each demonstrated in our reference
implementation: encryption of data at rest and in transit using an approved
algorithm (`src/security/encryption.js` — AES-256-GCM, a FIPS-140-2-approved
algorithm and key length), role-based access control that fails closed — an
unrecognized or missing role is always denied, never defaulted to an access level
(`src/access-control/authorize.js`) — and identification/authentication with an
explicit timeout and capped retry on every external identity-provider call, so a
slow or unreachable provider fails safely rather than hanging
(`src/auth/identityProvider.js`). [Describe your firm's secure-SDLC practices —
code review, dependency scanning, static analysis tooling — here.]

### ADA, GDPR, and other regional compliance

The CMS and portal are built to WCAG 2.1 Level AA from the component level up, per
the RFP's constraint. [Name your firm's specific accessibility audit process/tooling
and any GDPR- or regional-privacy-specific handling beyond what's described under
Privacy below.]

### Hosting, patching, security, and backup requirements

[This is a company commitment, not something a reference build can answer — name
your actual hosting provider/data-center commitment (RFP requires US-based data
storage), patch cadence, and backup schedule/retention here.] Our reference
implementation's audit-logging pattern (every security-relevant event — access
attempts, authentication attempts, encryption operations — recorded with a
timestamp) is the kind of evidence trail a real hosting/patching program would feed
into for the one-year audit-log retention the RFP requires.

### Frequency of security reviews / vulnerability testing

[Name your firm's actual cadence here — e.g., quarterly vulnerability scans, annual
third-party penetration test.] Internally, our reference build includes an automated
security-compliance checklist (`src/security/securityAudit.js`) that verifies, on
every run: the encryption algorithm and key length are FIPS-140-2-approved, a
tampered ciphertext is rejected rather than silently decrypted, and access control
still denies an unauthorized edit while allowing an authorized one — each check, and
the overall run, is logged. This is an honest, narrow automated check, not a claim of
full NIST SP 800-53 compliance (that baseline has roughly 300 controls, most of them
organizational/procedural rather than code-level) — see the note below.

### Post-launch services (maintenance, updates, enhancements, support)

[Name your firm's actual support-tier structure, business hours (RFP requires
8:00 AM–5:00 PM Central, Mon–Fri excluding NTMWD holidays), and emergency/after-hours
resource here.]

### Prioritizing and resolving support tickets

[Describe your firm's ticket-triage/SLA structure here.]

### Inherent Scope of Work challenges and plan to meet requirements

Two categories of challenge are visible directly from the RFP and from building a
reference implementation against it:

1. **SharePoint portal redesign constraints.** The RFP strongly prefers native
   Microsoft 365/SharePoint capabilities to minimize long-term support complexity.
   Our approach uses modern SharePoint pages, web parts, and hub-site navigation
   rather than custom code, consistent with that preference. [Confirm specific
   SharePoint licensing/tenant assumptions with NTMWD during discovery.]
2. **Identity-provider integration is the single largest technical unknown at
   proposal stage**, since the actual shape of NTMWD's existing network
   technologies (LDAP/AD, specific SSO provider) is not detailed in the RFP itself.
   Our authentication layer is built against a swappable interface specifically so
   the real integration can be plugged in during discovery without redesigning the
   access-control or audit-logging layers around it (`src/auth/identityProvider.js`
   takes any `verify` implementation). We would confirm NTMWD's specific identity
   infrastructure as an early discovery-phase task, not an assumption baked into
   pricing.

### Security incident response plan

Any suspected security incident is reported to NTMWD's Communications Manager (or
designee) and Security Manager (or designee) within 24 hours of discovery, per the
RFP's own requirement. Our reference build's audit-logging pattern — every
authentication attempt, access-control decision, and encryption operation recorded
with a timestamp, actor, and outcome — is the kind of evidence base a real incident
response process investigates from. [Name your firm's actual incident-response
process, escalation chain, and any named IR retainer/vendor here.]

### Ability to support each security/system-integrity requirement in the Scope of Work

A direct, honest mapping from the RFP's own requirements to what this reference
build demonstrates today:

| RFP requirement | Status in reference build |
|---|---|
| FIPS 140-2 compliant encryption | Demonstrated: AES-256-GCM, tamper detection verified (`src/security/encryption.js`) |
| MFA support | Not yet implemented in the reference build; architecturally compatible (swappable identity-provider interface) — **must be a firm commitment for the actual delivered system**, not left at reference-build maturity |
| Admin access / RBAC | Demonstrated: fail-closed role-based access control (`src/access-control/`) |
| Audit logging | Demonstrated across every security-relevant module; **in-memory only in the reference build — production requires persistent, 1-year-retained storage**, per the RFP |
| Security incident response | Process described above; reference build provides the audit trail it would run on |
| NIST SP 800-53 (moderate) | **Not claimed as met** — this is a compliance-program/documentation requirement (system security plan, authorization boundary, control tailoring), not something a reference codebase can satisfy by itself; see the honesty note below |

**Honesty note, because this goes in a signed government proposal:** the reference
build in this repository validates specific technical mechanisms (encryption
algorithm choice, access-control logic, auth timeout/retry behavior, audit-logging
pattern) against representative/placeholder data — it is not a certified, deployed,
production system, and it does not by itself constitute NIST SP 800-53 compliance,
a completed system security plan, or a disaster recovery capability. Those are real
deliverables this proposal must commit to producing during the engagement, not
things already finished. Overstating this would misrepresent the proposal.

### Firm's relevant experience relating to the services/products requested

[This belongs primarily in Section 5 (Past Experience) — cross-reference it here
rather than duplicating. Name 2–3 of the most security/compliance-relevant past
engagements specifically.]

### FIPS 140-2 compliant encryption — detailed

Our reference implementation uses AES-256-GCM (a FIPS-140-2-approved algorithm and
key length) for data at rest, verified two ways: a successful round-trip
(encrypt→decrypt recovers the original value) and tamper detection (a single
flipped byte in the ciphertext causes decryption to fail closed rather than
returning corrupted data silently) — both independently tested
(`test/security-encryption.test.js`). [Confirm your firm's actual encryption-in-
transit (TLS version/cipher suite policy) and key-management/rotation approach for
the production system here.]

### Privacy requirements — can/cannot meet

[This needs a firm-level commitment, not a reference-build claim.] Our reference
build's access-control and audit-logging patterns are the structural pieces a real
privacy program builds on (who accessed what, when, and whether it was authorized),
but the privacy program itself — data classification, consent management, retention
schedules — is a deliverable of the engagement, not a pre-existing artifact.

### Privacy protections to be documented

- **Purpose statements for PII collection:** [to be developed during discovery,
  specific to what the consolidated site and portal actually collect]
- **Data quality/integrity checks:** validation and verification is an extension of
  the same fail-closed pattern demonstrated in our access-control layer
- **Data minimization/retention:** [firm commitment needed — tie to NTMWD's records
  retention schedule]
- **Location of data storage:** [name your actual hosting region/provider — the RFP
  requires all data to be stored in the United States]

### Identification and authentication requirements; integration with NTMWD network technologies

This is the single requirement our reference build demonstrates most directly
end-to-end. `src/auth/` implements login (valid credentials authenticated, invalid
credentials denied — never a default allow), wrapped in an explicit timeout and
capped retry against the identity-provider call (so a slow or down identity service
fails safely with a clear error rather than hanging indefinitely), with every
attempt — granted or denied — logged with a user ID and timestamp
(`test/auth.test.js`, `test/auth-server.test.js`, both passing over real HTTP
requests). The identity-provider check itself is built against a swappable
interface specifically so that NTMWD's real LDAP/SSO system can be integrated
without redesigning the surrounding authentication, access-control, or audit-logging
layers. As the RFP allows, if the proposed system is hosted outside the NTMWD
network, access would use single sign-on (SSO) integration with multi-factor
authentication (MFA) — **MFA is not yet built in the reference implementation and
must be named as a firm delivery commitment**, not implied by the auth layer's
current maturity.
