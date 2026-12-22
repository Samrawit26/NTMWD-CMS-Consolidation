# RFP No. 27-025-P — Section 3: Methodology and Approach (DRAFT)

**Status: draft for Ali's review. Not final. Bracketed items need real company facts
this session does not have and must not invent.** Technical claims below are grounded
in the working reference implementation in this repository (file paths cited); where
the RFP asks about company-wide process, tools, or track record, that is bracketed for
your team to fill in rather than guessed.

---

### Overall methodology for website strategy, design, development, and deployment

[COMPANY NAME]'s methodology follows four phases — discovery, design, build, and
launch/transition — each closing with a client sign-off before the next begins, so
NTMWD controls scope at every stage rather than reviewing only at the end.

To validate the proposed technical approach ahead of award, we built a working
reference implementation of the core platform mechanics described below — not a
finished production system, but real, tested code demonstrating the architecture we
propose: domain consolidation with audited redirects, role-based access control,
identification/authentication, encryption and compliance checks, and a caching/
performance layer. [See the attached Command Center and demo, or: available on
request.]

### Approach to designing scalable websites within a SaaS CMS

Our consolidation approach keeps the main `ntmwd.com` domain and the Water4Otter and
Bois d'Arc Lake subdomains as distinct, independently brandable sites sharing one
underlying platform — each subdomain resolves through an explicit redirect/routing
layer rather than being flattened into the main site, which is what the RFP's
"distinct, unique design" requirement for the main and sub domains requires. Our
reference build demonstrates this routing and audit-logging mechanism end to end
(`src/consolidation/`).

### Discovery process for understanding client needs, goals, and user journeys

[COMPANY NAME]'s discovery phase includes stakeholder interviews across NTMWD
Communications, IT, and department content owners; a content and traffic audit of
both existing sites; and user-journey mapping for the audiences named in the RFP's
objectives (residents, Member Cities, employees, prospective applicants). [Describe
your firm's standard discovery deliverables/duration here.]

### Modular, reusable components within a SaaS CMS

The RFP's required component library — hero banners, narrative/story layouts,
card-based grids, image galleries, infographic displays, timelines, accordions/tabs,
and quote blocks — is delivered as a drag-and-drop block library so NTMWD's own staff
can assemble new pages without developer involvement, per the RFP's own requirement.
[Name your CMS platform/vendor and component-library approach here — this RFP requires
a SaaS CMS, so the specific product (e.g., Contentful, Sitecore SaaS, HubSpot CMS, AEM
as Cloud Service) must be named by your team.]

### UX/UI design process: user testing, accessibility, responsiveness

Our design process targets WCAG 2.1 Level AA from the first wireframe, not as a
post-launch audit — every component in the shared library is built and tested against
that standard before it enters the page builder, so non-technical editors cannot
assemble an inaccessible page by composing accessible pieces. [Describe your firm's
user-testing methodology and tooling here.]

### Mobile responsiveness and cross-browser compatibility

The site and portal are built responsive-first for iOS and Android smartphones and
tablets, and tested against the current and one prior version of Chrome, Safari, Edge,
and Firefox, per the RFP's stated constraint. [Cite specific past-project evidence of
this here — Section 5 should carry the detailed case studies.]

### SEO best practices

[Describe your firm's SEO approach — technical SEO (sitemaps, structured data,
redirect/canonical handling) is directly supported by our consolidation and
redirect-mapping approach (`src/consolidation/redirectMap.js`), which preserves
existing URL equity during migration rather than breaking inbound links.]

### Analytics, tagging frameworks, and performance monitoring

The platform is built compatible with Google Analytics and standard tagging
frameworks, per the RFP's requirement. [Name the specific analytics/tag-management
stack and performance-monitoring tools your firm standardizes on.]

### Performance optimization: site speed, caching, image optimization

This is directly demonstrated in our reference build (`src/performance/`): a
TTL-based cache layer serves repeat requests without recomputing them, every
cache operation is logged with a timestamp for auditability, and an image-optimization
pipeline produces smaller, content-preserving versions of uploaded images — all
exercised against real HTTP requests in our test suite (`test/performance-*.test.js`).
In production this plugs into [name your CDN/edge-caching and image-codec vendor —
our reference implementation validates the caching/audit logic itself, not a specific
commercial CDN contract].

### Sample project timeline with key milestones and decision points

[Insert your firm's standard timeline here, keyed to this RFP's own term: contract
execution → kickoff → discovery/content audit → design sign-off → build → content
migration → UAT → launch → warranty/support period. Each phase should name a client
decision point, consistent with the "Implementation" tasks named in the Scope of
Work (kickoff meeting, planning/strategy meetings, design concept discovery, launch).]

### Project change management

All scope changes are documented in writing and require sign-off before work
proceeds, consistent with the RFP's own Change Orders process (General Terms and
Conditions §2). [Describe your firm's specific change-request tooling/process.]

### Tools and platforms for project management, communication, and deliverable tracking

[Name your firm's PM tool, communication channels, and deliverable-tracking approach
here.]

### Assistance required from NTMWD's staff

We anticipate needing: (1) designated content/communications and IT points of contact
for discovery and UAT; (2) access to existing website content, assets, and the current
SharePoint tenant for inventory and migration planning; (3) timely review/sign-off at
each phase gate; (4) department editors available for CMS and portal training.

### Downtime notification process (planned and unplanned outages)

Planned maintenance windows are communicated to NTMWD in advance on an agreed
schedule; unplanned outages trigger an immediate notification to the designated NTMWD
contact, followed by a written incident summary once service is restored — this
mirrors the audit-logged, timestamped event pattern used throughout our reference
build, so "when it happened" and "what happened" are never reconstructed after the
fact from memory. [Name your specific notification channel/SLA commitment here.]

### Remote access for system management

[Describe your remote-management approach and name the specific enterprise-approved
mechanism you will use (e.g., VPN with MFA, a managed bastion/jump host, vendor
SaaS-admin console with SSO) — the RFP requires this to be an enterprise-approved
mechanism, not ad hoc remote access, and ties directly into the identification/
authentication approach described in Section 4.]

### Brand consistency across templates, pages, and components

The shared component library and a single design-token/theme layer ensure every page
built from it — on the main domain or either subdomain — inherits consistent type,
color, and spacing rules, with the NTMWD logo in a common header enforced at the
template level rather than left to each page author.

### Supporting future scalability and new features without a full redesign

Because pages are assembled from the shared block library rather than hand-built,
adding a new block type or feature extends every future page without touching pages
already built — the same principle our reference architecture applies to backend
capabilities (e.g., the caching layer and the authentication layer are both built as
swappable components behind a stable interface, so a real backend or identity
provider can be substituted later without rewriting the pages/routes that depend on
them).
