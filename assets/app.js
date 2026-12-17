// Command Center app shell. Reads .colaberry/plan.json, progress.json and
// manifest.json at runtime — nothing from those files is ever hard-coded here.
// Illustrative SAMPLE_* constants below are the one deliberate exception:
// they exist only to show the shape of the Overview tab in Sample mode and
// are always rendered behind a visible SAMPLE label.
//
// Build status: paused at the Overview checkpoint (Step 2 of STORY-000).
// Overview is fully built from the files below. The other eight tabs are
// reachable, as this rule requires, but each renders a plain "not built yet"
// state rather than fake content — say "build the rest" to continue.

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

const BUILT_TABS = new Set(["overview"]);

const MODE_KEY = "ntmwd_cms_consolidation_mode";

const state = {
  plan: null,
  progress: null,
  manifest: null,
  loadError: null,
  mode: localStorage.getItem(MODE_KEY) === "sample" ? "sample" : "real",
};

// ---- Sample-mode illustrative data (Overview only; never read as fact) ----

const SAMPLE_OVERVIEW = {
  problem: "Our two separate NTMWD websites are hard for residents to navigate and expensive for staff to keep updated.",
  success_definition: "One consolidated, fast, secure site that staff can update without a developer.",
  release_pct: { r0: 60, r1: 0, r2: 15 },
  totals: { stories_total: 18, stories_verified: 3, criteria_total: 61, criteria_passed: 22, points_awarded: 180 },
};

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

function pauseBanner() {
  return `
    <div class="pause-banner">
      <strong>Build paused here for review.</strong> Only the Overview tab is built so far.
      The other eight tabs are reachable from the nav above, and each says plainly that it
      is not built yet. Say <strong>"build the rest"</strong> to continue with them.
    </div>
  `;
}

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

  let html = pauseBanner();
  if (sample) html += sampleBanner();

  // Hero: project identity + the student's own words, where recorded.
  html += `
    <div class="card">
      <h3>${escapeHtml(plan?.project?.name || "Untitled project")}</h3>
      <p>${escapeHtml(plan?.project?.descriptor || "")}</p>
    </div>
  `;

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

  // Release track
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

  // Next story to build
  if (sample) {
    html += card("#/projectmgmt", `<h3>Next story to build</h3><p>SAMPLE — Enable SSO for Staff Portal</p>`);
  } else if (nextStory) {
    html += card(`#/projectmgmt/${nextStory.id}`, `<h3>Next story to build</h3><p>${escapeHtml(nextStory.id)} — ${escapeHtml(nextStory.title)}</p>`);
  } else {
    html += emptyState("Every plan story is verified. Nothing left to build.");
  }

  // Headline counts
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

// ---- Tabs: not built yet (reachable, honest, never locked) ----

function renderNotBuilt(tabLabel) {
  return `
    <div class="empty-state">
      <strong>${escapeHtml(tabLabel)} — not built yet.</strong><br>
      Say "build the rest" when Overview looks right, and this tab gets built next.
    </div>
  `;
}

// ---- Router ----

function renderMain() {
  const main = document.getElementById("main");
  const hash = location.hash.replace(/^#\//, "");
  const [tabKey] = hash.split("/");
  const activeKey = tabKey || "overview";
  const tab = TABS.find((t) => t.key === activeKey);

  renderNav();

  if (!tab) {
    main.innerHTML = emptyState("Unknown tab.");
    return;
  }

  if (tab.key === "overview") {
    main.innerHTML = renderOverview();
  } else {
    main.innerHTML = renderNotBuilt(tab.label);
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
