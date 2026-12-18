// Command Center app shell. Reads .colaberry/plan.json, progress.json and
// manifest.json at runtime — nothing from those files is ever hard-coded here.
// Illustrative SAMPLE_* constants below are the one deliberate exception:
// they exist only to show the shape of a tab in Sample mode and are always
// rendered behind a visible SAMPLE label.

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "outcomes", label: "Outcomes" },
  { key: "users", label: "Users & Use Case" },
  { key: "guardrails", label: "Guardrails" },
  { key: "systems", label: "Systems" },
  { key: "projectmgmt", label: "Project Management" },
  { key: "agents", label: "AI Agents" },
  { key: "knowledgebase", label: "Knowledge Base" },
  { key: "datamodel", label: "Data Model" },
];

const MODE_KEY = "ntmwd_cms_consolidation_mode";

const state = {
  plan: null,
  progress: null,
  manifest: null,
  dataModel: null,
  loadError: null,
  mode: localStorage.getItem(MODE_KEY) === "sample" ? "sample" : "real",
};

// ---- Sample-mode illustrative data (never read as fact anywhere) ----

const SAMPLE_OVERVIEW = {
  problem: "Our two separate NTMWD websites are hard for residents to navigate and expensive for staff to keep updated.",
  success_definition: "One consolidated, fast, secure site that staff can update without a developer.",
  release_pct: { r0: 60, r1: 0, r2: 15 },
  totals: { stories_total: 18, stories_verified: 3, criteria_total: 61, criteria_passed: 22, points_awarded: 180 },
};

const SAMPLE_OUTCOMES = [
  { id: "m-1", statement: "Resident time-to-find-a-form on the new site.", baseline: "4+ minutes (student estimate)", target: "under 1 minute" },
  { id: "m-2", statement: "Staff hours per month spent updating both sites.", baseline: "20 hours/month (student estimate)", target: "8 hours/month" },
];

const SAMPLE_SYSTEMS = ["SharePoint Online", "Managed hosting provider"];

// ---- Helpers ----

function escapeHtml(s) {
  if (s === null || s === undefined) return "";
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function isSample() { return state.mode === "sample"; }

function sampleBanner() {
  return `<div class="sample-banner">SAMPLE DATA — this is illustrative, not from your repo.</div>`;
}

function emptyState(text) {
  return `<div class="empty-state">${escapeHtml(text)}</div>`;
}

function card(href, inner) {
  return `<a class="card clickable" href="${href}">${inner}</a>`;
}

function backLink(href, label) {
  return `<a class="back-link" href="${href}">&larr; Back to ${escapeHtml(label)}</a>`;
}

function statusDot(st) {
  return `<span class="status-dot ${st}"></span>`;
}

function findProgressStory(storyId) {
  return (state.progress?.stories || []).find((s) => s.id === storyId) || null;
}

function storyById(id) {
  return (state.plan?.stories || []).find((s) => s.id === id) || null;
}

function requirementById(id) {
  return (state.plan?.requirements || []).find((r) => r.id === id) || null;
}

function requirementsFulfilledBy(storyId) {
  return (state.plan?.requirements || []).filter((r) => (r.fulfilled_by || []).includes(storyId));
}

// A story's verification is written by the platform once it has read this
// repo. Until then it is null — that is "not checked yet", not a zero and
// not the same as a story with no progress entry at all ("not started").
function storyVerification(storyId) {
  const p = findProgressStory(storyId);
  if (!p) return { dotClass: "not_started", label: "Not started" };
  if (!p.verification) return { dotClass: "not_started", label: "Not checked yet" };
  const st = p.verification.state;
  const labels = { not_started: "Not started", in_progress: "In progress", submitted: "Submitted", verified: "Verified" };
  return { dotClass: st, label: labels[st] || st };
}

function stateLabel(st) {
  return { not_started: "Not started", in_progress: "In progress", submitted: "Submitted", verified: "Verified" }[st] || st;
}

// ---- Data loading ----

async function loadJson(path) {
  const res = await fetch(path, { cache: "no-store" });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

async function loadAll() {
  try {
    const [plan, progress, manifest] = await Promise.all([
      loadJson("./.colaberry/plan.json"),
      loadJson("./.colaberry/progress.json"),
      loadJson("./.colaberry/manifest.json"),
    ]);
    state.plan = plan;
    state.progress = progress;
    state.manifest = manifest;
    state.loadError = null;
  } catch (e) {
    state.loadError = e.message || String(e);
    return;
  }

  // command-center/data-model.json is optional: its absence is an honest
  // empty state on the Data Model tab, not a load failure for the rest of
  // the app.
  try {
    state.dataModel = await loadJson("./command-center/data-model.json");
  } catch (e) {
    state.dataModel = null;
  }
}

// ---- Header: title, data-as-of staleness, sample toggle ----

function renderHeader() {
  document.getElementById("app-title").textContent = "Command Center";
  document.getElementById("app-descriptor").textContent = state.plan?.project?.descriptor || "";

  const stamp = document.getElementById("data-as-of");
  const genAt = state.manifest?.generated_at;
  if (!genAt) {
    stamp.textContent = "Data as of: unknown";
    stamp.classList.remove("stale");
  } else {
    const d = new Date(genAt);
    const ageMs = Date.now() - d.getTime();
    const ageDays = ageMs / (1000 * 60 * 60 * 24);
    const absolute = d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
    let relative;
    if (ageDays < 1) relative = "today";
    else if (ageDays < 2) relative = "1 day ago";
    else relative = `${Math.floor(ageDays)} days ago`;
    stamp.textContent = `Data as of ${absolute} (${relative})`;
    if (ageDays > 7) {
      stamp.textContent += " — sync from the portal to refresh";
      stamp.classList.add("stale");
    } else {
      stamp.classList.remove("stale");
    }
  }

  document.querySelectorAll(".sample-toggle button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === state.mode);
    btn.onclick = () => {
      state.mode = btn.dataset.mode;
      localStorage.setItem(MODE_KEY, state.mode);
      renderHeader();
      renderMain();
    };
  });
}

// ---- Nav ----

function renderNav() {
  const hash = location.hash.replace(/^#\//, "");
  const activeKey = hash.split("/")[0] || "overview";
  const nav = document.getElementById("tabs");
  nav.innerHTML = TABS.map(
    (t) => `<a href="#/${t.key}" class="${t.key === activeKey ? "active" : ""}">${escapeHtml(t.label)}</a>`
  ).join("");
}

// ---- Tab: Overview ----

function releaseVerifiedPct(rel) {
  if (!rel.story_ids.length) return null;
  const verified = rel.story_ids.filter((id) => storyVerification(id).label === "Verified").length;
  return Math.round((100 * verified) / rel.story_ids.length);
}

function nextStoryToBuild() {
  const stories = state.plan?.stories || [];
  const sorted = [...stories].sort((a, b) => (a.due_on || "").localeCompare(b.due_on || ""));
  return sorted.find((s) => storyVerification(s.id).label !== "Verified") || null;
}

function renderOverview() {
  const sample = isSample();
  if (state.loadError) {
    return emptyState(`Could not load project data: ${state.loadError}`);
  }

  const plan = state.plan;
  const progress = state.progress;
  const releases = plan?.releases || [];
  const totals = sample ? SAMPLE_OVERVIEW.totals : progress?.totals;
  const planStoryCount = (plan?.stories || []).length;

  let html = "";
  if (sample) html += sampleBanner();

  html += `
    <div class="card">
      <h3>${escapeHtml(plan?.project?.name || "Untitled project")}</h3>
      <p>${escapeHtml(plan?.project?.descriptor || "")}</p>
    </div>
  `;

  // Link only: the Command Center never reads demo/demo-spec.json or shows its sample
  // values as its own. The connected demo is a separate, self-contained preview.
  html += card("demo/index.html", `<h3>Preview the finished app &rarr;</h3><p>A clickable, sample-data walkthrough of what this system will look like once built.</p>`);

  if (sample) {
    html += `<div class="hero-quote">"${escapeHtml(SAMPLE_OVERVIEW.problem)}"</div>`;
    html += `<div class="hero-quote">Success looks like: "${escapeHtml(SAMPLE_OVERVIEW.success_definition)}"</div>`;
  } else {
    const entries = plan?.derived?.understanding?.entries || [];
    const problem = entries.find((e) => e.dimension === "problem");
    const success = entries.find((e) => e.dimension === "success_definition");
    if (problem) html += `<div class="hero-quote">"${escapeHtml(problem.value)}"</div>`;
    if (success) html += `<div class="hero-quote">Success looks like: "${escapeHtml(success.value)}"</div>`;
    if (!problem && !success) {
      html += emptyState("No intake quotes recorded yet for this project.");
    }
  }

  const demoKey = plan?.schedule?.demo_release_key;
  const nextStory = sample ? null : nextStoryToBuild();
  const youAreHereKey = sample ? "r0" : nextStory?.release;

  html += `<div class="release-track">`;
  releases.forEach((r) => {
    const pct = sample ? SAMPLE_OVERVIEW.release_pct[r.key] ?? 0 : releaseVerifiedPct(r) ?? 0;
    const isDemo = r.key === demoKey;
    const isHere = r.key === youAreHereKey;
    html += `
      <div class="release-segment ${isDemo ? "demo-target" : ""}">
        <div class="bar"><div class="bar-fill" style="width:${pct}%"></div></div>
        <div class="release-label">${escapeHtml(r.name)}${isDemo ? " · demo target" : ""}</div>
        ${isHere ? `<div class="here-flag">YOU ARE HERE</div>` : ""}
      </div>
    `;
  });
  html += `</div>`;

  if (sample) {
    html += card("#/projectmgmt", `<h3>Next story to build</h3><p>SAMPLE — Enable SSO for Staff Portal</p>`);
  } else if (nextStory) {
    html += card(`#/projectmgmt/${nextStory.id}`, `<h3>Next story to build</h3><p>${escapeHtml(nextStory.id)} — ${escapeHtml(nextStory.title)}</p>`);
  } else {
    html += emptyState("Every plan story is verified. Nothing left to build.");
  }

  if (totals) {
    const note = sample
      ? ""
      : `<p style="font-size:0.78rem;color:var(--color-muted);">(${planStoryCount} plan stories, plus this Command Center — counts above reflect what has been checked so far)</p>`;
    html += `
      <div class="card-grid">
        ${card("#/projectmgmt", `<h3>Stories verified</h3><div class="big-number">${totals.stories_verified} of ${totals.stories_total}</div>`)}
        ${card("#/knowledgebase", `<h3>Criteria passed</h3><div class="big-number">${totals.criteria_passed} of ${totals.criteria_total}</div>`)}
        ${card("#/projectmgmt", `<h3>Points awarded</h3><div class="big-number">${totals.points_awarded}</div>`)}
      </div>
      ${note}
    `;
  } else {
    html += emptyState("progress.totals is not set yet.");
  }

  return html;
}

// ---- Tab: Outcomes ----

function renderOutcomes(rest) {
  const sample = isSample();
  let html = sample ? sampleBanner() : "";

  if (sample) {
    html += `<div class="card-grid">` + SAMPLE_OUTCOMES.map((m) => `
      <div class="card">
        <h3>${escapeHtml(m.statement)}</h3>
        <p>${escapeHtml(m.baseline)} &rarr; ${escapeHtml(m.target)}</p>
        <p style="font-size:0.78rem;color:var(--color-muted);">Current value: not measured yet</p>
      </div>
    `).join("") + `</div>`;
    return html;
  }

  const measures = state.plan?.derived?.measures || [];
  const understanding = state.plan?.derived?.understanding?.entries || [];
  const success = understanding.find((e) => e.dimension === "success_definition");

  if (measures.length === 0) {
    html += emptyState("Your plan carries no numeric target yet.");
    if (success) {
      html += `<div class="hero-quote">As you stated it, not yet a measured target: "${escapeHtml(success.value)}"</div>`;
    }
    return html;
  }

  html += `<div class="card-grid">` + measures.map((m) => `
    <div class="card">
      <h3>${escapeHtml(m.statement)}</h3>
      <p style="font-size:0.78rem;color:var(--color-muted);">Current value: not measured yet</p>
    </div>
  `).join("") + `</div>`;
  return html;
}

// ---- Tab: Users & Use Case ----

function rolesStories(role) {
  const owners = state.plan?.derived?.owners || [];
  const match = owners.find((o) => o.role.toLowerCase() === role.toLowerCase());
  return match ? match.story_ids : [];
}

function renderUsers(rest) {
  const sample = isSample();
  const roles = state.plan?.derived?.roles || [];
  if (roles.length === 0) return emptyState("The plan has no roles yet.");

  if (rest[0]) {
    const role = roles.find((r) => r.toLowerCase() === decodeURIComponent(rest[0]).toLowerCase());
    if (!role) return emptyState("Role not found.");
    const storyIds = rolesStories(role);
    return `
      ${sample ? sampleBanner() : ""}
      ${backLink("#/users", "Users & Use Case")}
      <div class="card">
        <h3>${escapeHtml(role)}</h3>
        <p>No narrative sentence has been recorded for this role's stories yet — ${escapeHtml(role)}
        is cross-referenced here only through story ownership (<code>plan.derived.owners</code>).</p>
        ${storyIds.length
          ? `<p>${storyIds.map((id) => {
              const s = storyById(id);
              const v = storyVerification(id);
              return `<a class="tag" href="#/projectmgmt/${id}">${escapeHtml(id)} ${statusDot(v.dotClass)}${escapeHtml(s ? s.title : id)}</a>`;
            }).join(" ")}</p>`
          : `<p>No stories cross-referenced to this role yet.</p>`}
      </div>
    `;
  }

  return `
    ${sample ? sampleBanner() : ""}
    <div class="card-grid">
      ${roles.map((r) => {
        const count = rolesStories(r).length;
        return card(`#/users/${encodeURIComponent(r)}`, `<h3>${escapeHtml(r)}</h3><p>${count} ${count === 1 ? "story" : "stories"} cross-referenced</p>`);
      }).join("")}
    </div>
  `;
}

// ---- Tab: Guardrails ----

function guardrailEnforcement(req) {
  const ids = req?.fulfilled_by || [];
  if (ids.length === 0) return { backed: false, note: "No story is linked to this requirement yet.", states: [] };
  const states = ids.map((id) => ({ id, v: storyVerification(id) }));
  const allVerified = states.every((x) => x.v.label === "Verified");
  return {
    backed: allVerified,
    note: allVerified
      ? "Backed by stories whose criteria are verified."
      : "Not yet enforced — this is a promise made, not yet kept.",
    states,
  };
}

function renderGuardrails(rest) {
  const sample = isSample();
  const guardrails = state.plan?.derived?.guardrails || [];
  if (guardrails.length === 0) return emptyState("The plan has no guardrail yet, so there is nothing to show here. Worth fixing before building further.");

  if (rest[0]) {
    const g = guardrails.find((x) => x.id === rest[0]);
    if (!g) return emptyState("Guardrail not found.");
    const req = requirementById(g.id);
    const enf = guardrailEnforcement(req);
    return `
      ${sample ? sampleBanner() : ""}
      ${backLink("#/guardrails", "Guardrails")}
      <div class="card">
        <h3>${escapeHtml(g.id)} <span class="tag safe">${g.kind === "hard_rule" ? "never, no exceptions" : "approval"}</span></h3>
        <p>${escapeHtml(g.statement)}</p>
        ${g.kind === "approval" ? `<p>Approver: ${g.approver ? escapeHtml(g.approver) : "approver not named yet"}</p>` : ""}
        <p>${escapeHtml(enf.note)}</p>
        ${enf.states.length ? `<p>${enf.states.map((x) => `<a class="tag" href="#/projectmgmt/${x.id}">${escapeHtml(x.id)} ${statusDot(x.v.dotClass)}${escapeHtml(x.v.label)}</a>`).join(" ")}</p>` : ""}
      </div>
    `;
  }

  return `
    ${sample ? sampleBanner() : ""}
    <table class="kb-table">
      <thead><tr><th>Guardrail</th><th>Kind</th><th>Stories</th><th>Enforced?</th></tr></thead>
      <tbody>
        ${guardrails.map((g) => {
          const req = requirementById(g.id);
          const enf = guardrailEnforcement(req);
          return `
            <tr>
              <td><a href="#/guardrails/${g.id}">${escapeHtml(g.id)}</a> — ${escapeHtml(g.statement)}</td>
              <td><span class="tag ${g.kind === "hard_rule" ? "safe" : ""}">${g.kind === "hard_rule" ? "never, no exceptions" : "approval"}</span></td>
              <td>${(req?.fulfilled_by || []).join(", ") || `<span class="tag gap">none linked</span>`}</td>
              <td>${enf.backed ? "Enforced" : "Not yet enforced"}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

// ---- Tab: Systems ----

function systemUsers(name) {
  // Which stories/agents reference this system by name. Nothing in the plan
  // currently links a story to a system name, so this is honestly empty for
  // every system today — not a bug, just nothing to find yet.
  return (state.plan?.stories || []).filter((s) => (s.title || "").toLowerCase().includes(name.toLowerCase()));
}

function renderSystems(rest) {
  const sample = isSample();
  const systems = sample ? SAMPLE_SYSTEMS : (state.plan?.derived?.systems || []);

  if (rest[0]) {
    const name = decodeURIComponent(rest[0]);
    if (!systems.includes(name)) return emptyState("System not found.");
    const users = systemUsers(name);
    return `
      ${sample ? sampleBanner() : ""}
      ${backLink("#/systems", "Systems")}
      <div class="card">
        <h3>${statusDot("not_started")}${escapeHtml(name)}</h3>
        <p style="font-size:0.78rem;color:var(--color-muted);">Not checked from here — connection status is a fact about the running system, not this repo.</p>
        <p>${users.length ? `Used by: ${users.map((s) => `<a class="tag" href="#/projectmgmt/${s.id}">${escapeHtml(s.id)}</a>`).join(" ")}` : "No story or agent references this system by name yet."}</p>
      </div>
    `;
  }

  let html = sample ? sampleBanner() : "";

  if (systems.length === 0) {
    html += emptyState("Your plan names no external system yet.");
    return html;
  }

  html += `<div class="card-grid">` + systems.map((s) => card(`#/systems/${encodeURIComponent(s)}`, `
      <h3>${statusDot("not_started")}${escapeHtml(s)}</h3>
      <p style="font-size:0.78rem;color:var(--color-muted);">Not checked from here — connection status is a fact about the running system, not this repo.</p>
  `)).join("") + `</div>`;
  return html;
}

// ---- Tab: Project Management ----

function allStoriesSorted() {
  return [...(state.plan?.stories || [])].sort((a, b) => (a.due_on || "").localeCompare(b.due_on || ""));
}

function daysBetween(a, b) {
  if (!a || !b) return 0;
  return Math.round((new Date(a) - new Date(b)) / 86400000);
}

function renderProjectMgmt(rest) {
  const sample = isSample();
  const plan = state.plan;

  if (rest[0]) {
    const s = storyById(rest[0]);
    if (!s) return emptyState("Story not found.");
    const v = storyVerification(s.id);
    const reqs = requirementsFulfilledBy(s.id);
    const slip = daysBetween(s.due_on, s.due_baseline_on);
    return `
      ${sample ? sampleBanner() : ""}
      ${backLink("#/projectmgmt", "Project Management")}
      <div class="card">
        <h3>${escapeHtml(s.id)} — ${escapeHtml(s.title)}</h3>
        <p>${statusDot(v.dotClass)}${escapeHtml(v.label)} · release ${escapeHtml(s.release)} · owner: ${escapeHtml(s.owner_agent || "not assigned")}</p>
        <p>Due ${escapeHtml(s.due_on)} (first given as ${escapeHtml(s.due_baseline_on)}${slip ? `, slipped ${slip} day(s)` : ""})</p>
        <p>${s.narrative ? escapeHtml(s.narrative) : "No narrative sentence recorded yet."}</p>
        <p><strong>Acceptance criteria:</strong> ${s.acceptance_criteria.length ? s.acceptance_criteria.map(escapeHtml).join("<br>") : "none recorded yet"}</p>
        <p><strong>Requirements this fulfils:</strong> ${reqs.length ? reqs.map((r) => `<a class="tag" href="#/knowledgebase/${r.id}">${escapeHtml(r.id)}</a>`).join(" ") : "none linked"}</p>
      </div>
    `;
  }

  let html = sample ? sampleBanner() : "";
  const releases = plan?.releases || [];
  const schedule = plan?.schedule;

  if (!schedule) {
    html += emptyState("plan.schedule is not set — this chart is undated.");
  } else {
    const start = new Date(schedule.build_start);
    const end = new Date(schedule.build_end);
    const totalDays = Math.max(1, (end - start) / 86400000);
    html += releases.map((r) => {
      if (!r.starts_on || !r.ends_on) {
        return `<div class="gantt-row"><div>${escapeHtml(r.name)}</div><div style="font-size:0.8rem;color:var(--color-muted);">undated (${r.story_ids.length} stories)</div></div>`;
      }
      const left = Math.max(0, ((new Date(r.starts_on) - start) / 86400000 / totalDays) * 100);
      const width = Math.max(2, ((new Date(r.ends_on) - new Date(r.starts_on)) / 86400000 / totalDays) * 100);
      return `
        <div class="gantt-row">
          <div>${escapeHtml(r.name)}${r.key === schedule.demo_release_key ? " · demo target" : ""}</div>
          <div class="gantt-track"><div class="gantt-bar ${r.key === schedule.demo_release_key ? "demo" : ""}" style="left:${left}%;width:${width}%"></div></div>
        </div>
      `;
    }).join("");
  }

  html += `
    <table class="kb-table" style="margin-top:var(--space-4);">
      <thead><tr><th>Story</th><th>Release</th><th>Status</th><th>Due</th><th>First given</th><th>Slippage</th></tr></thead>
      <tbody>
        ${allStoriesSorted().map((s) => {
          const v = storyVerification(s.id);
          const slip = daysBetween(s.due_on, s.due_baseline_on);
          return `
            <tr>
              <td><a href="#/projectmgmt/${s.id}">${escapeHtml(s.id)} — ${escapeHtml(s.title)}</a></td>
              <td>${escapeHtml(s.release)}</td>
              <td>${statusDot(v.dotClass)}${escapeHtml(v.label)}</td>
              <td>${escapeHtml(s.due_on)}</td>
              <td>${escapeHtml(s.due_baseline_on)}</td>
              <td>${slip ? `${slip} day(s)` : "none"}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;

  return html;
}

// ---- Tab: AI Agents ----

function renderAgents(rest) {
  const sample = isSample();
  const owners = state.plan?.derived?.owners || [];
  if (owners.length === 0) return emptyState("No story ownership recorded yet.");

  if (rest[0]) {
    const role = owners.find((o) => o.role.toLowerCase() === decodeURIComponent(rest[0]).toLowerCase());
    if (!role) return emptyState("Owner not found.");
    return `
      ${sample ? sampleBanner() : ""}
      ${backLink("#/agents", "AI Agents")}
      <div class="card">
        <h3>${escapeHtml(role.role)}</h3>
        <p>This is an owner, not a scoped AI agent — no agent roster has been defined for this plan yet.</p>
        <p>Skills needed: none recorded yet. Skills built: none built yet.</p>
        <p>${role.story_ids.map((id) => {
          const s = storyById(id);
          const v = storyVerification(id);
          return `<a class="tag" href="#/projectmgmt/${id}">${escapeHtml(id)} ${statusDot(v.dotClass)}${escapeHtml(s ? s.title : id)}</a>`;
        }).join(" ")}</p>
      </div>
    `;
  }

  return `
    ${sample ? sampleBanner() : ""}
    <div class="empty-state" style="text-align:left;">
      These cards are story owners, not scoped AI agents — this plan has no agent roster yet
      (<code>plan.agents</code> is empty). No agent has ever run, so there is nothing to report
      as a success rate: it reads "no runs recorded" below, never a number.
    </div>
    <div class="card-grid">
      ${owners.map((o) => card(`#/agents/${encodeURIComponent(o.role)}`, `
        <h3>${escapeHtml(o.role)}</h3>
        <p>${o.story_ids.length} ${o.story_ids.length === 1 ? "story" : "stories"} owned</p>
        <p style="font-size:0.78rem;color:var(--color-muted);">No runs recorded</p>
      `)).join("")}
    </div>
  `;
}

// ---- Tab: Knowledge Base ----

function renderKnowledgeBase(rest) {
  const sample = isSample();
  const requirements = state.plan?.requirements || [];

  if (rest[0]) {
    const r = requirementById(rest[0]);
    if (!r) return emptyState("Requirement not found.");
    const stories = (r.fulfilled_by || []).map((id) => ({ id, s: storyById(id), v: storyVerification(id) }));
    return `
      ${sample ? sampleBanner() : ""}
      ${backLink("#/knowledgebase", "Knowledge Base")}
      <div class="card">
        <h3>${escapeHtml(r.id)} <span class="tag ${r.kind === "SAFE" ? "safe" : "func"}">${escapeHtml(r.kind)}</span> <span class="tag">${escapeHtml(r.priority)}</span></h3>
        <p>${escapeHtml(r.statement)}</p>
        <p>Cluster: ${escapeHtml(r.cluster)}</p>
        ${stories.length
          ? `<p>${stories.map((x) => `<a class="tag" href="#/projectmgmt/${x.id}">${escapeHtml(x.id)} ${statusDot(x.v.dotClass)}${escapeHtml(x.v.label)}</a>`).join(" ")}</p>`
          : `<p><span class="tag gap">No story fulfils this requirement yet.</span></p>`}
      </div>
    `;
  }

  let html = sample ? sampleBanner() : "";

  html += `<input type="text" class="kb-search" id="kb-search-input" placeholder="Search requirements, stories, owners…">`;
  html += `<div id="kb-search-result"></div>`;

  html += `
    <table class="kb-table">
      <thead><tr><th>Requirement</th><th>Kind</th><th>Priority</th><th>Fulfilled by</th></tr></thead>
      <tbody>
        ${requirements.map((r) => {
          const gap = r.priority === "must" && (!r.fulfilled_by || r.fulfilled_by.length === 0);
          return `
            <tr>
              <td><a href="#/knowledgebase/${r.id}">${escapeHtml(r.id)}</a> — ${escapeHtml(r.statement)}</td>
              <td><span class="tag ${r.kind === "SAFE" ? "safe" : "func"}">${escapeHtml(r.kind)}</span></td>
              <td>${escapeHtml(r.priority)}</td>
              <td>${gap ? `<span class="tag gap">gap — no story linked</span>` : (r.fulfilled_by || []).join(", ")}</td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;

  setTimeout(() => {
    const input = document.getElementById("kb-search-input");
    if (!input) return;
    input.addEventListener("input", () => {
      const q = input.value.trim().toLowerCase();
      const result = document.getElementById("kb-search-result");
      if (!q) { result.innerHTML = ""; return; }
      const hits = [];
      requirements.forEach((r) => {
        if (r.id.toLowerCase().includes(q) || r.statement.toLowerCase().includes(q)) {
          hits.push(`<a href="#/knowledgebase/${r.id}">${escapeHtml(r.id)}</a> — ${escapeHtml(r.statement)} (Knowledge Base)`);
        }
      });
      (state.plan?.stories || []).forEach((s) => {
        if (s.id.toLowerCase().includes(q) || s.title.toLowerCase().includes(q)) {
          hits.push(`<a href="#/projectmgmt/${s.id}">${escapeHtml(s.id)}</a> — ${escapeHtml(s.title)} (Project Management)`);
        }
      });
      (state.plan?.derived?.owners || []).forEach((o) => {
        if (o.role.toLowerCase().includes(q)) {
          hits.push(`<a href="#/agents/${encodeURIComponent(o.role)}">${escapeHtml(o.role)}</a> (AI Agents)`);
        }
      });
      result.innerHTML = hits.length
        ? `<div class="kb-answer">${hits.join("<br>")}</div>`
        : `<div class="kb-answer">No match for "${escapeHtml(q)}" in this repo's data.</div>`;
    });
  }, 0);

  return html;
}

// ---- Tab: Data Model ----

function renderDataModel(rest) {
  const sample = isSample();
  let html = sample ? sampleBanner() : "";

  const entities = state.dataModel?.entities || [];
  if (entities.length === 0) {
    html += emptyState(
      "No data model has been proposed yet. The proposed tables and fields belong in " +
      "command-center/data-model.json (the student's own design, labelled \"proposed, not built\"), " +
      "which does not exist in this repo yet — nothing is invented here in its place."
    );
    return html;
  }

  if (rest[0]) {
    const e = entities.find((x) => x.entity === decodeURIComponent(rest[0]));
    if (!e) return html + emptyState("Entity not found.");
    html += `
      ${backLink("#/datamodel", "Data Model")}
      <div class="card">
        <h3>${escapeHtml(e.entity)}</h3>
        <p>Fields: ${e.fields.map((f) => `<span class="tag">${escapeHtml(f)}</span>`).join(" ")}</p>
        <p>Relationships: ${e.relationships.map((r) => escapeHtml(r)).join("; ")}</p>
      </div>
    `;
    return html;
  }

  html += `<p class="breadcrumb">${escapeHtml(state.dataModel.status || "proposed, not built")} — ${escapeHtml(state.dataModel.note || "")}</p>`;
  html += `<div class="card-grid">${entities
    .map((e) => card(`#/datamodel/${encodeURIComponent(e.entity)}`, `<h3>${escapeHtml(e.entity)}</h3><div class="breadcrumb">${e.fields.length} fields</div>`))
    .join("")}</div>`;
  return html;
}

// ---- Router ----

function renderMain() {
  const main = document.getElementById("main");
  const hash = location.hash.replace(/^#\//, "");
  const parts = hash.split("/");
  const activeKey = parts[0] || "overview";
  const rest = parts.slice(1);
  const tab = TABS.find((t) => t.key === activeKey);

  renderNav();

  if (!tab) {
    main.innerHTML = emptyState("Unknown tab.");
    return;
  }

  if (state.loadError && tab.key !== "overview") {
    main.innerHTML = emptyState(`Could not load project data: ${state.loadError}`);
    return;
  }

  switch (tab.key) {
    case "overview": main.innerHTML = renderOverview(); break;
    case "outcomes": main.innerHTML = renderOutcomes(rest); break;
    case "users": main.innerHTML = renderUsers(rest); break;
    case "guardrails": main.innerHTML = renderGuardrails(rest); break;
    case "systems": main.innerHTML = renderSystems(rest); break;
    case "projectmgmt": main.innerHTML = renderProjectMgmt(rest); break;
    case "agents": main.innerHTML = renderAgents(rest); break;
    case "knowledgebase": main.innerHTML = renderKnowledgeBase(rest); break;
    case "datamodel": main.innerHTML = renderDataModel(rest); break;
    default: main.innerHTML = emptyState("Unknown tab.");
  }
}

// ---- Boot ----

async function boot() {
  await loadAll();
  renderHeader();
  renderMain();
  window.addEventListener("hashchange", () => {
    renderHeader();
    renderMain();
  });
}

boot();
