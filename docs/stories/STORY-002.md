# STORY-002 · Implement Role-Based Access Control

**As a** content manager, **I want** role-based access control, **so that** only authorized
personnel can edit content.

## Done means

- Given a user role, when accessing the CMS, then permissions are enforced according to the role.
- Given an unauthorized user, when attempting to edit content, then access is denied.
- Trust: Ensure access logs capture all access attempts.

## What this story built

A walking-skeleton RBAC layer under `src/access-control/`:

- `roles.js` — the CMS roles (`admin`, `content_manager`, `viewer`) and which actions each may
  perform (`view_content`, `edit_content`). No real identity provider exists yet, so this is the
  current source of truth for who may do what.
- `authorize.js` — `authorize(role, action)` is a pure permission check that fails closed: an
  unrecognized or missing role is always denied, never given a default access level (the
  "incorrect role assignments" failure path). `authorizeAndLog()` wraps it so every attempt,
  granted or denied, is written to an audit log — reusing `createAuditLog` from STORY-001's
  `src/consolidation/auditLog.js` rather than building a second one.
- `server.js` — `createAccessControlServer()` wraps the check in a real HTTP server guarding a
  `/content` route: `GET` requires `view_content`, any other method requires `edit_content`.

`test/access-control.test.js` covers the permission logic directly: a content manager editing
(happy path), a viewer denied edit (unauthorized access), and an unrecognized or missing role
denied rather than defaulted (incorrect role assignment), plus that both outcomes land in the
audit log with a timestamp. `test/access-control-server.test.js` repeats the key cases as real
HTTP requests against a real socket. All 17 tests in the repo pass (`npm test`).

### A decision worth recording: no real identity provider

The caller's role is read from an `x-user-role` header, which anyone can set to any value — it is
not verified against a real authenticated session, login, or identity provider. This build has no
credentials or access to a real IdP, so the header is a stand-in, not real authentication. The
project owner confirmed that for this stage, the tested enforcement and audit-logging mechanism
against that stand-in satisfies the acceptance criteria; wiring in a real identity provider is
future work, not a blocker for this story.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

1. **Permissions enforced according to role** — `authorize()` and the `/content` route both check
   the caller's role against `ROLE_PERMISSIONS` before allowing `view_content` or `edit_content`;
   tested as a direct call and as a real HTTP request.
2. **Unauthorized user denied when editing** — a `viewer` role gets a real 403 from
   `createAccessControlServer()` on any edit attempt; tested directly.
3. **Access logs capture all access attempts** — every call to `authorizeAndLog()`, granted or
   denied, including requests with no role header at all, is recorded with a role, action,
   outcome, and timestamp; tested directly and over real HTTP.

## Not done yet

- A real identity provider — roles are asserted by the caller via a header, not verified.
- Persistence for the access-attempt audit log (in-memory only, same as STORY-001's).
- Finer-grained permissions (e.g. per-content-item ownership) — this story only distinguishes
  viewing from editing, per the requirement as written.

## Confidence

**65%** that this story is complete and correct as a demonstration of role-based enforcement and
audit logging; not a claim that unauthorized users are kept out of a real CMS, since nothing here
verifies who a caller actually is. Confidence would rise significantly once a real identity
provider replaces the `x-user-role` stand-in, and further with persistent audit storage.
