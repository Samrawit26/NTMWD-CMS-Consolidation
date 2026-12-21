# STORY-013 · Integrate Identification and Authentication Mechanisms

**As a** system administrator, **I want** to integrate identification and authentication
mechanisms with NTMWD's existing network technologies, **so that** user access is secure and
seamless.

## Done means

- Given a user with valid credentials, when they attempt to log in, then they are authenticated
  successfully.
- Given a user with invalid credentials, when they attempt to log in, then access is denied.
- Trust: All authentication attempts are logged with timestamps and user IDs.

## What this story built

A walking-skeleton authentication layer under `src/auth/`:

- `credentialStore.js` — a small in-memory demo user store (`verifyCredentials(username,
  password)`), standing in for NTMWD's real LDAP/SSO directory. Only password hashes are ever
  compared; nothing here is a real NTMWD credential.
- `identityProvider.js` — `createIdentityProvider()` wraps the credential check in the
  timeout-and-capped-retry pattern this repo requires for every external call (CLAUDE.md): a slow
  response raises `AuthTimeoutError` instead of hanging, and a provider that fails on every call
  retries a capped number of times before raising `AuthServiceUnavailableError`, never retrying
  forever. A timeout itself is not retried, since retrying a stalled call would just stack up more
  unbounded waits.
- `authenticate.js` — `authenticateAndLog()` wraps the provider call with an audit-log entry for
  every attempt, granted or denied, recording a user ID and outcome — reusing `createAuditLog`
  from STORY-001's `src/consolidation/auditLog.js` rather than building a third logger (STORY-002
  reused it for access attempts; this is the same module for authentication attempts).
- `server.js` — `createAuthServer()` wraps that logic in a real `http` server: `POST /login` with
  a `{username, password}` JSON body returns 200 (authenticated), 401 (invalid credentials), 504
  (identity provider timeout), or 503 (identity provider unavailable after capped retries).

`test/auth.test.js` covers the permission logic directly: valid credentials (happy path), invalid
credentials and an unrecognized username (failure), a slow provider timing out (network timeout
failure path), a provider that fails every call surfacing as service-unavailable after capped
retries rather than hanging (authentication-service-unavailable failure path), and that every
attempt — granted or denied — is logged with a timestamp and user ID. `test/auth-server.test.js`
repeats the key cases as real HTTP requests against a real socket, including the 504 and 503
paths. All 36 tests in the repo pass (`npm test`), 11 of them new for this story.

### A decision worth recording: no real NTMWD LDAP/SSO access

`credentialStore.js` uses a small set of demo users because this build has no credentials or
network access to NTMWD's actual LDAP or SSO identity provider — connecting to a real one is
outside what this environment can do, the same gap STORY-002 hit for roles. The timeout-and-retry
wrapper in `identityProvider.js` is real and is what actually satisfies "every external call gets
an explicit timeout and capped retries"; it is written so a real LDAP/SSO client can be swapped in
as the `verify` function later without changing `authenticate.js` or `server.js` at all. Per this
story's own stop condition ("you need a credential, an account, or access to an external system
that you do not have"), this is flagged here rather than silently worked around: the mechanism is
demonstrated and tested end to end against the stand-in, but it is not a claim that NTMWD's real
directory is wired in.

### Acceptance criteria — now ticked `true` in `.colaberry/progress.json`

1. **Valid credentials are authenticated** — `verifyCredentials()` matches a known user's hashed
   password and `authenticateAndLog()` reports `authenticated`; tested directly and as a real
   HTTP 200 from `POST /login`.
2. **Invalid credentials are denied** — a wrong password or unrecognized username yields
   `invalid_credentials`, never a default allow; tested directly and as a real HTTP 401.
3. **All authentication attempts are logged with timestamps and user IDs** — every call to
   `authenticateAndLog()`, granted or denied, is recorded with a `userId`, a `granted` outcome,
   and a `recordedAt` timestamp; tested directly and over real HTTP for both outcomes.

## Not done yet

- A real identity provider — `credentialStore.js` is a demo stand-in, not NTMWD's LDAP/SSO.
- Persistence for the authentication audit log (in-memory only, same as STORY-001/002's).
- Session issuance (tokens/cookies) after a successful login — this story only covers the
  authenticate step itself, per the requirement as written.
- MFA, mentioned in the project-wide guardrails (REQ-018), is not implemented here; it belongs to
  the security-hardening stories (STORY-010) that guardrail traces to.

## Confidence

**70%** that this story is complete and correct as a demonstration of the authentication
mechanism — the timeout/retry wrapper, the audit logging, and the accept/deny logic are all real
and tested over real HTTP, including both named failure paths beyond invalid credentials (network
timeout, service unavailable). Not a claim that NTMWD's real users can actually log in, since that
needs the real LDAP/SSO connection this environment cannot reach. Confidence would rise to ~90%
with a real identity-provider client plugged in as `verify`, and higher still with persistent
audit storage and session issuance on top.
