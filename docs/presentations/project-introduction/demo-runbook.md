# Demo Runbook — NTMWD CMS Consolidation

*This 90-second project-introduction slot has no scripted demo segment and no Q&A time. This runbook is backup corroboration only — use it if a stakeholder asks, outside the scripted presentation, to see the "What this project changes" claim proven live. Do not make production changes to produce this: there is no production system for this project yet, and nothing below needs one.*

## Starting state

- A clean checkout of the NTMWD-CMS-Consolidation repository, Node.js installed.
- No project servers running.
- No production system exists for this project — there is nothing live to accidentally affect. Everything below runs locally against the repository's own code and fixtures.

## Safe sample data

- **Hostnames:** `ntmwd-public.example` (subdomains `wylie`, `sachse`, `princeton`) and `ntmwd-district.example` (subdomains `melissa`, `anna`) — documented placeholders in `src/consolidation/domains.js`, not real NTMWD domains.
- **Role header value:** `content_manager` / `viewer` — demonstration values read from a request header, not a real user account or login.

No real NTMWD data, credentials, or systems are touched at any point.

## Exact actions

1. **Start the consolidation redirect server.**
   Run: `PORT=3000 node src/consolidation/server.js`
   Say before: "This is the real redirect server, not a mockup."
   Expected observable outcome: console prints `Consolidation redirect server listening on port 3000`.

2. **Request a mapped subdomain.**
   Run: `curl -i -H "Host: wylie.ntmwd-public.example" http://localhost:3000/`
   Say before: "Watch the status code and the Location header."
   Expected observable outcome: `HTTP/1.1 301` with `Location: http://wylie.ntmwd.com`.
   Say after: "The subdomain is preserved under the new domain — it isn't flattened."

3. **Request an unmapped hostname.**
   Run: `curl -i -H "Host: unknown.example" http://localhost:3000/`
   Expected observable outcome: `HTTP/1.1 404`.
   Say after: "That miss, like the hit before it, is written to the audit log with a timestamp."

4. **Start the access-control server.**
   Run: `ACCESS_CONTROL_PORT=3001 node src/access-control/server.js`
   Expected observable outcome: console prints `Access-control server listening on port 3001`.

5. **Request an edit as an authorized role.**
   Run: `curl -i -X PUT -H "x-user-role: content_manager" http://localhost:3001/content`
   Expected observable outcome: `HTTP/1.1 200` with body `Content updated`.

6. **Request the same edit as an unauthorized role.**
   Run: `curl -i -X PUT -H "x-user-role: viewer" http://localhost:3001/content`
   Expected observable outcome: `HTTP/1.1 403`.
   Say after: "Same code path, different role, denied — and logged either way."

## Recovery path

- If a server fails to start because the port is already in use, stop only the process you just started (Ctrl+C) and re-run the same command. Never stop or touch any other running process on the machine.
- If an expected outcome doesn't match (for example, no 301 comes back), stop, say so plainly — "that's not behaving the way the story describes, let me come back to you on that" — and do not claim it worked anyway.
- When finished, stop both servers with Ctrl+C. Nothing persists: the audit log for both servers is in-memory only, so no further cleanup is needed.

## Backup plan

If a live run isn't possible (no laptop, no network, time pressure), fall back to reading the relevant acceptance-criteria section aloud from `docs/stories/STORY-001.md` and `docs/stories/STORY-002.md`, and offer to send the actual `npm test` output afterward rather than asserting the behavior from memory.
