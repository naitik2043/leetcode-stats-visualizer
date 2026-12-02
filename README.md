<h1 align="center">LeetMetric</h1>
<p align="center"><strong>DSA Performance Intelligence & Developer Progress Workspace</strong></p>
<p align="center">Turn public coding data and your own practice history into clearer next steps.</p>

<p align="center">
  <a href="https://leetmetric-sooty.vercel.app"><strong>Live application</strong></a> ·
  <a href="https://github.com/naitik2043/leetcode-stats-visualizer"><strong>Source code</strong></a> ·
  <a href="docs/PRODUCT-ROADMAP.md"><strong>Product roadmap</strong></a>
</p>

<p align="center">
  <img alt="Quality checks" src="https://github.com/naitik2043/leetcode-stats-visualizer/actions/workflows/quality.yml/badge.svg?branch=main">
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-green.svg">
  <img alt="JavaScript" src="https://img.shields.io/badge/Frontend-Vanilla%20JavaScript-yellow">
  <img alt="Node.js" src="https://img.shields.io/badge/Backend-Node.js%20%2F%20Vercel-339933">
  <img alt="MongoDB" src="https://img.shields.io/badge/Database-MongoDB-47A248">
</p>

> LeetMetric is an independent learning and analytics workspace. It is not affiliated with or endorsed by LeetCode.

---

## What is LeetMetric?

Most coding dashboards stop after showing how many problems you have solved. LeetMetric is designed to help you understand the practice behind those numbers.

It combines public LeetCode profile analytics with private goals, daily snapshots, revision notes, mistake patterns, editable DSA roadmaps, profile comparisons and developer-platform summaries. Derived indicators are intentionally transparent: a directional signal is never presented as an official LeetCode metric, a proof of mastery or a hiring prediction.

**Product positioning:** LeetMetric focuses on the loop between *measure → understand → plan → practice → review*. It is an analytics-led DSA learning workspace, not merely a profile badge generator.

## Explore the application

| Area | Route | What it does |
|---|---|---|
| Public profile lookup | `/` | Look up a public LeetCode username without asking for platform credentials. |
| Dashboard | `/dashboard.html` | Signed-in workspace for profile analytics and personal practice records. |
| Compare | `/compare.html` | Compare two public profiles across difficulty, activity, topics and contest signals. |
| Performance intelligence | `/intelligence.html` | Inspect a transparent practice index, topic coverage candidates and evidence-linked suggestions. |
| DSA roadmap | `/roadmap.html` | Generate and edit 7-, 30- and 90-day topic plans. |
| Revision journal | Dashboard | Maintain private revision items, mistake categories and optional self-recorded attempt/time metadata. |
| Code Review Lab | `/code-lab.html` | Run browser-only static pattern checks for C++, Java, Python, JavaScript and C. |
| Interview readiness | `/readiness.html` | Combine observable DSA signals with a user-entered preparation self-assessment. |
| Mock interview | `/mock-interview.html` | Practice timed original DSA prompts and record structured reasoning and self-review. |
| Progress reports | `/reports.html` | Preview and export private progress data as JSON, CSV or print-friendly reports. |
| Developer profile | `/developer-profile.html` | View public LeetCode, Codeforces and GitHub signals together, including Codeforces rating history and bounded GitHub repository/language summaries. |
| AI DSA Coach | `/coach.html` | Get authenticated hints, debugging guidance and complexity explanations. Latest saved profile metrics and up to five private revision entries can be included only through separate per-request consent; responses cite selected evidence. |
| Company prep kits | `/company-prep.html` | Create private role/company problem packs and track individual progress. |
| Contest intelligence | `/contest-intelligence.html` | Analyze LeetCode and Codeforces rating history and contest trends. |
| Verified community | `/community.html` | Verify GitHub profile ownership and optionally publish to a minimal leaderboard. |
| Operations | `/operations.html` | Inspect service health, scheduled checks and public incident history. |
| Features / FAQ | `/features.html`, `/faq.html` | Review shipped capabilities, boundaries and common questions. |

## Feature implementation status

The following matrix separates shipped code from optional service configuration and intentionally limited product scope.

| Feature | Implementation status | Availability / boundary |
|---|---|---|
| Advanced DSA Intelligence | Implemented | Deterministic analytics and evidence-linked recommendations. |
| Spaced Repetition | Implemented | SM-2 scheduling with due, upcoming and mastered filters. |
| Problem Practice Timer | Implemented | Session stopwatch persists elapsed seconds when stopped; it does not auto-capture LeetCode submissions. |
| AI DSA Coach | Implemented — Vercel OIDC + free model | Uses Vercel deployment OIDC and the zero-priced `nvidia/nemotron-3.5-lightning-free` Gateway model by default; `AI_API_KEY` is optional for BYOK. Saved profile/revision context requires separate per-request consent and displays evidence references. |
| Chrome Extension | Implemented | Manifest V3 quick capture; install locally as an unpacked extension. No Chrome Web Store publication is claimed. |
| Company Preparation Kits | Implemented | Private user-curated company/role packs; no official employer question bank is bundled. |
| Contest Intelligence | Implemented | LeetCode public contest data and Codeforces public rating history, subject to upstream availability and rate limits. |
| Verified Developer Profiles | Implemented with scope limitation | GitHub profile ownership is verified through a short-lived public-bio challenge. LeetCode and Codeforces usernames are public lookups, not identity-verified links. |
| Community & Leaderboards | Core leaderboard implemented | Minimal verified-GitHub leaderboard with explicit opt-in and unpublish. Posts, comments and direct messages remain deferred until moderation/reporting controls are available. |

`Implemented` means the feature code and its repository tests are present; it does not imply that optional third-party credentials have been configured in the live Vercel environment or that an extension has been published to a browser store.

## Product capabilities

Release procedure: see [docs/RELEASE-RUNBOOK.md](docs/RELEASE-RUNBOOK.md). PR #12 and PR #13 are merged into main. Git-triggered Vercel deployments remain disabled for main and both feature branches; source merges and CI validation do not authorize a production redeploy.

### Public LeetCode analytics
- Solved totals and Easy / Medium / Hard distribution.
- Accepted and total submission counts, acceptance rate and global ranking when returned by LeetCode.
- Public submission calendar, active days and current streak where available.
- Contest rating, rank, participation and rating history where available.
- Topic/tag-level solved counts, with overlapping tag categories kept explicit.
- Data freshness metadata and clearly labelled stale-snapshot fallback during transient upstream failures.

### Comparison and personal progress
- Side-by-side public profile comparison with difficulty, submission, topic, activity and contest dimensions.
- Shareable comparison URLs and CSV export.
- Private daily snapshots, historical solved-count trends and 180-day retention.
- 7-day and 30-day goals based on saved snapshot baselines.
- Private revision queue and mistake journal.
- SM-2 spaced-repetition scheduling with recall ratings, due/upcoming/mastered filters and automatically calculated next-review dates. A successful review schedules the next interval; mastery remains an explicit user decision.
- Per-problem practice stopwatch that persists exact elapsed seconds when stopped.
- Optional attempts-before-acceptance and manual time fields for entries a user records manually.
- Browser-generated profile card and dashboard practice planner.

### Learning and interview tools
- A shared, deterministic intelligence engine for normalized data, UTC activity windows, practice signals and recommendations.
- Optional AI Coach context grounding from the latest saved public-profile snapshot and/or up to five recently updated private revision entries, with separate saved-data consent, exact evidence references and a visible AI-generated label. Context is off by default.
- An equal-weight practice foundation index covering problem volume, difficulty balance, topic breadth and recent consistency.
- Evidence-linked recommendations and lower solved-count topic candidates.
- Personalized 7-, 30- and 90-day editable roadmap generation, with local progress and account synchronization.
- Static code-pattern heuristics for common loops, sorting and collection patterns.
- Interview-preparation self-assessment using user-entered ratings.
- Timed mock interview practice with original prompts, pause/resume timer, structured notes, a five-dimension deterministic self-review rubric and browser-local history.

### Developer and account workspace
- Public profile overview for LeetCode, Codeforces and GitHub.
- Account registration, login/logout, password-reset flow and saved LeetCode username.
- HttpOnly-cookie sessions, password hashing and owner-scoped private records.
- Account JSON export, formula-safe CSV export and paginated Code Vault export.
- Transaction-backed account deletion with a record-count verification receipt.
- Optional one-time Paste Vault handoff integration.
- Contact request persistence and public Operations health/incident view.

> Availability depends on configuration and upstream provider responses. See [limitations](#data-integrity-and-known-limitations) and the [feature index](https://leetmetric-sooty.vercel.app/features.html).

## How LeetMetric differs

The product is intentionally focused on using analytics to drive a personal learning loop. The comparison below is based on publicly documented capabilities of the referenced products, not a claim that one product is universally better.

| Product | Primary strength | Distinctive capabilities | LeetMetric opportunity |
|---|---|---|---|
| **Codolio** | Broad coding workspace and developer portfolio | Multi-platform question tracker, linked notes, sheets/custom lists, company kits, profile verification/C-Score, event tracker and browser extension. | Go deeper on personal performance interpretation: transparent metric methodology, private historical snapshots, longitudinal trends and recommendations grounded in the user's measured profile. |
| **CPTracker** | Problem-level time tracking | Timed attempts, tried/solved states, time by difficulty/topic and faster/slower topic insights. | Complement public profile metrics with robust user-owned practice history; consider explicit timer/attempt capture rather than inferring time from public submissions. |
| **LeetMetric** | Analytics-led DSA progress workspace | Public profile analytics, comparison, snapshots, goals, revision journal, deterministic intelligence, roadmaps, reports and developer summary. | Build defensible, longitudinal learning insights and reduce manual tracking friction without overstating data quality. |

LeetMetric does **not** currently replace every capability in those products. Codolio's documented breadth around collaborative sheets, company-wise kits, profile verification and its extension is a meaningful benchmark; CPTracker's attempt-level time tracking highlights a data gap that public LeetCode profile APIs do not solve. The strongest strategy is to build a differentiated product rather than copy every feature.

### Competitive references
- [Codolio feature overview](https://codolio.com/help-center/article/key-features-overview)
- [Codolio profile tracker](https://codolio.com/help-center/article/building-your-ultimate-portfolio-profile-tracker)
- [Codolio question tracker](https://codolio.com/help-center/article/question-tracker)
- [Codolio sheets](https://codolio.com/help-center/article/sheets-in-codolio)
- [Codolio event tracker](https://codolio.com/help-center/article/event-tracker)
- [CPTracker](https://www.cptracker.org/)

## Product direction: how LeetMetric can become exceptional

The goal should not be “more cards on a dashboard”. It should be **better decisions from trustworthy evidence**. These are the highest-leverage product bets, ordered by value and dependency.

### 1. Make practice analytics genuinely longitudinal
- Add attempt-level events through an explicit user workflow or browser extension: started, ran, submitted, verdict, language, elapsed time and notes.
- Show solve-time distributions by difficulty and topic, retry patterns, time-to-acceptance and trends over comparable periods.
- Distinguish automatically observed data from manually entered data and profile-derived estimates.
- Build an event model with idempotency keys, source attribution, timezone-aware timestamps and retention controls.

### 2. Upgrade recommendations from counters to learning plans
- Topic mastery should combine problem exposure, difficulty, recency, revision outcomes and (when available) time/attempt history.
- Use confidence intervals / minimum sample thresholds; do not label a topic “weak” from a handful of problems.
- Explain every recommendation with the exact evidence and the action it suggests.
- Extend the shipped SM-2 review workflow with configurable schedules, richer review outcomes and longitudinal retention analytics.

### 3. Build a first-class problem knowledge base
- Add a problem catalogue with stable platform + problem identifiers, canonical URLs, difficulty, tags and source attribution.
- Support personal lists, reusable pattern notes, linked problems, imports and deduplication.
- Add a browser extension only after a safe permission model and reliable problem identity mapping are designed.
- Keep private notes private and make public sharing an explicit action.

### 4. Improve the developer identity layer
- Add explicit provider verification rather than treating a username lookup as ownership proof.
- Expand platform coverage only where reliable, permitted data sources exist.
- Provide a public profile with source timestamps, verified/unverified badges, project links and shareable evidence.
- Avoid composite scores that hide methodology; publish weights and limitations for any score or leaderboard.

### 5. Raise reliability and product quality
- Add API contract tests around upstream response changes and schema validation.
- Monitor upstream error rates, cache age, p95 latency and rate-limit pressure.
- Add database indexes from observed query patterns, migration discipline and retention jobs.
- Strengthen accessibility, keyboard flows, empty/error/loading states and visual regression review.
- Use feature flags and incremental releases; preserve stable public routes and user data during refactors.

### Delivery sequence

| Phase | Focus | Acceptance signal |
|---|---|---|
| **P0 — Trust** | API contracts, data provenance, cache/freshness UX, metric methodology and error states. | No fabricated values; provider failures are distinguishable from empty profiles; core journeys pass automated checks. |
| **P1 — Learning telemetry** | Explicit attempt/timer capture and richer problem-level history. | A user can review tried and solved attempts with accurate duration and source metadata. |
| **P2 — Adaptive revision** | Spaced repetition and evidence-backed personalized review queues. | Review schedule can be explained, edited, completed and evaluated over time. |
| **P3 — Knowledge workspace** | Problem catalogue, linked notes, sheets, import/export and collaboration. | Problems deduplicate reliably and personal notes remain owner-scoped. |
| **P4 — Ecosystem** | Extension, provider verification, deeper platform integrations and public profile. | Permissions are minimal, ownership is proven and platform data is attributed. |

## Data integrity and known limitations

LeetMetric deliberately separates **provider facts**, **user-entered records** and **derived signals**.

- **Upstream dependency:** public LeetCode GraphQL is not a guaranteed versioned API. Fields may be partial, unavailable or change without notice.
- **Freshness:** public profile lookups use bounded caching and can return a clearly labelled stale snapshot during transient upstream failure.
- **Calendar semantics:** activity counts are submissions, not unique accepted problems, total practice time or complete attempt history.
- **Topic semantics:** tags overlap. A lower solved count is only a directional coverage candidate and does not prove weak mastery.
- **Practice index:** a limited, transparent learning signal—not an employer score, hiring prediction or validated readiness assessment.
- **Roadmap:** generated topic plan that users can edit; it is not a verified list of curated problem URLs.
- **Code Review Lab:** browser-only static pattern matching. It is not an AST compiler, AI reviewer, sandbox, correctness proof or complexity guarantee.
- **Mock interviews:** deterministic practice and self-review, not AI evaluation or an assessment of actual interview performance.
- **Attempt/time analytics:** public profile data does not provide reliable per-problem retries, first-attempt acceptance or time-to-solve. Optional attempts and manual durations are user-entered; the built-in stopwatch stores exact seconds only when the user stops it. It does not automatically capture LeetCode submissions.
- **Developer lookups:** Codeforces and GitHub lookups are read-only public username queries, not proof that the profiles belong to the same person. GitHub repository language/star summaries sample up to 100 owner repositories.
- **Integrations:** Paste Vault requires its own deployment and shared MongoDB configuration. Password recovery requires a verified email sender configuration.

These boundaries are part of the product contract. Do not silently convert missing data into zero or describe estimates as verified facts.

## Architecture

```text
Browser
  |
  +-- Static HTML / CSS / Vanilla JavaScript
  |     +-- Public multi-page site
  |     +-- Dashboard, comparison and learning tools
  |     +-- Shared deterministic intelligence engine
  |
  +-- Vercel Node.js serverless functions
        +-- /api/leetcode/:username
        |     +-- LeetCode public GraphQL
        |     +-- normalized response + bounded cache + freshness metadata
        |
        +-- /api/developer/:platform/:username
        |     +-- Codeforces public API / GitHub REST API
        |
        +-- /api/auth/*
        |     +-- password hashing + HttpOnly JWT cookie
        |
        +-- /api/workspace/*
        |     +-- account profile, snapshots, goals, revisions, roadmaps
        |     +-- exports, owner-scoped access and verified deletion
        |
        +-- /api/integrations/paste
        |     +-- short-lived single-use integration ticket
        |
        +-- /api/contact
              +-- validated contact request
                    |
                    v
                  MongoDB
```

The intelligence engine and Code Review Lab run in the browser. The Code Review Lab does not execute submitted code.

## Repository structure

```text
.
├── pages/                 # Static public and application pages
├── assets/
│   ├── css/               # Shared and page-specific styles
│   ├── js/                # Browser modules and intelligence engine
│   └── images/            # Favicon and preview artwork
├── api/                   # Vercel serverless API handlers
├── server/
│   ├── models/            # Mongoose data models
│   └── workspace/         # Workspace route logic
├── tests/
│   ├── contracts/         # HTML and asset contracts
│   ├── e2e/               # Playwright browser journeys
│   ├── integration/       # MongoDB integration coverage
│   └── unit/              # Node.js unit tests
├── scripts/               # Local and CI tooling
├── docs/                  # Product roadmap and engineering notes
├── .github/workflows/     # Quality CI and health monitoring
├── package.json
├── playwright.config.js
└── vercel.json
```

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend runtime | Node.js on Vercel Functions |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | bcryptjs, jsonwebtoken, HttpOnly cookies |
| LeetCode data | Public LeetCode GraphQL endpoint |
| Developer data | Codeforces public API, GitHub REST API |
| Hosting | Vercel |
| Email recovery | Resend (optional, requires verified sender) |
| Testing | Node.js built-in test runner, Playwright, axe-core |
| CI | GitHub Actions |


### Advanced learning and community tools
- **AI DSA Coach** — authenticated, consent-gated Socratic tutoring through Vercel AI Gateway. Production uses Vercel OIDC (`VERCEL_OIDC_TOKEN`) and the zero-priced `nvidia/nemotron-3.5-lightning-free` model by default, so no provider API key is stored. `AI_API_KEY` is optional for BYOK/local development; `AI_MODEL` and `AI_BASE_URL` are configurable. No model credential is exposed to the browser. By default, the coach uses the submitted prompt only; users may separately opt in per request to share the latest saved profile snapshot and/or up to five private revision entries, which are cited as evidence. It never executes or verifies code.
- **Private company preparation packs** — owner-scoped CRUD, version-checked updates, problem status tracking and JSON export. Packs are user-curated and are not represented as official employer question lists.
- **Contest intelligence** — LeetCode public contest ranking/history and Codeforces public `user.rating` history, with transparent descriptive rating-change and volatility calculations.
- **GitHub ownership verification** — temporary one-time challenge in the public GitHub profile bio, hashed server-side and expiring after 15 minutes. No GitHub OAuth or password is requested.
- **Opt-in verified leaderboard** — shows only explicitly published profiles whose GitHub ownership was verified. Public fields are limited to display name, short bio, GitHub handle, saved LeetCode username and latest saved solved count. Email and private workspace data are excluded.
- **Chrome Manifest V3 quick capture** — reads the current LeetCode problem title, canonical problem URL and best-effort difficulty when the user opens the extension, then opens the LeetMetric dashboard with a prefilled revision form. It does not scrape submission history or send page data to a third party.

### AI and extension configuration
The production AI Coach uses Vercel OIDC authentication (enabled in the Vercel project settings), so `VERCEL_OIDC_TOKEN` is injected at runtime and no standalone API key is needed. The default model, `nvidia/nemotron-3.5-lightning-free`, is listed at $0 input and output token pricing in the Vercel AI Gateway model catalogue. Free-model availability and provider rate limits can change. For local development or Bring Your Own Key (BYOK), configure these server-side variables:
| Variable | Purpose |
|---|---|
| `AI_API_KEY` | Optional provider key for BYOK/local development; server-side only. Not required for Vercel OIDC. |
| `AI_MODEL` | Model identifier supported by the configured endpoint; default: `nvidia/nemotron-3.5-lightning-free`. |
| `AI_BASE_URL` | OpenAI-compatible API base URL. For Vercel AI Gateway use `https://ai-gateway.vercel.sh/v1`. |

For the Chrome extension, open `chrome://extensions`, enable Developer mode, select **Load unpacked**, and choose the repository's `extension/` folder. It asks only for the active tab and scripting permission needed for the capture action. The extension currently targets the hosted LeetMetric dashboard URL; update `APP_URL` in `extension/popup.js` before using a different deployment.

### Community verification and privacy boundaries
GitHub ownership is checked by reading the public profile bio for a one-time challenge; the token expires after 15 minutes and its hash is stored in MongoDB. Remove the challenge from the bio after verification. Publication is a separate opt-in action. Public leaderboard entries use the latest profile snapshot saved to the account. The current community release is a verified, opt-in directory/leaderboard; it does not include posts, direct messages or comments, which require a separate moderation and abuse-reporting design.
\n## Run locally

### Prerequisites
- Node.js 22 or later.
- npm.
- MongoDB Atlas or a local MongoDB replica set (transactions are used by account deletion).
- Vercel CLI.

### Setup

```bash
git clone https://github.com/naitik2043/leetcode-stats-visualizer.git
cd leetcode-stats-visualizer
npm install
cp .env.example .env
```

Configure the required environment variables in `.env`, then run:

```bash
npm run dev
```

### Environment variables

| Variable | Required for | Description |
|---|---|---|
| `MONGODB_URI` | Account workspace, snapshots, goals, revisions and contact | MongoDB connection string. |
| `JWT_SECRET` | Account sessions | Random secret with at least 32 characters. |
| `RESEND_API_KEY` | Password recovery | Resend API key. |
| `EMAIL_FROM` | Password recovery | Verified sender identity. |
| `APP_URL` | Recommended | Canonical application URL. |
| `PASTE_APP_URL` | Paste Vault handoff | Separate Paste Vault application origin. |
| `AI_API_KEY` | Optional AI DSA Coach | Encrypted server-side BYOK key; Vercel production uses OIDC and does not require this variable. |
| `AI_MODEL` | Optional AI DSA Coach | Provider-qualified model ID; default: `nvidia/nemotron-3.5-lightning-free`. |
| `AI_BASE_URL` | Optional AI DSA Coach | OpenAI-compatible base URL; Vercel AI Gateway: `https://ai-gateway.vercel.sh/v1`. |
| `UPSTASH_REDIS_REST_URL` | Optional | Upstash Redis REST endpoint. |
| `UPSTASH_REDIS_REST_TOKEN` | Optional | Server-side Upstash token. |

Generate a session secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env`, database credentials, API keys, reset tokens or production secrets.

### Local quality checks

```bash
npm run check
```

For browser tests:

```bash
npx playwright install chromium
npm run test:e2e
```

For MongoDB integration tests, configure the test database and run:

```bash
npm run test:integration
```

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | No-store application/database health check. |
| GET | `/api/leetcode/:username` | Public LeetCode profile analytics. |
| GET | `/api/developer/:platform/:username` | Public Codeforces or GitHub profile overview. |
| POST | `/api/auth/signup` | Create an account. |
| POST | `/api/auth/login` | Start a session. |
| POST | `/api/auth/logout` | End a session. |
| GET | `/api/auth/me` | Read current account. |
| POST | `/api/auth/forgot-password` | Request a password-reset email. |
| POST | `/api/auth/reset-password` | Consume a single-use password-reset token. |
| GET / POST | `/api/user/profile` | Read or update preferred LeetCode username. |
| DELETE | `/api/user/account` | Delete account and owned workspace data. |
| GET | `/api/user/export` | Export private account JSON, CSV or paginated Code Vault data. |
| GET / POST | `/api/roadmaps` | List or create account-synchronized roadmaps. |
| PATCH / DELETE | `/api/roadmaps/:id` | Update progress/title or delete an owned roadmap. |
| GET / POST | `/api/analytics/snapshots` | Read or save daily profile snapshots. |
| GET / POST | `/api/goals` | List or create private goals. |
| DELETE | `/api/goals/:id` | Delete an owned goal. |
| GET / POST | `/api/revisions` | List or create private revision items. |
| PATCH / DELETE | `/api/revisions/:id` | Update or delete an owned revision item. |
| POST | `/api/integrations/paste` | Create a one-time Paste Vault launch URL. |
| POST | `/api/contact` | Store a validated contact request. |

## Engineering quality

The repository includes:
- JavaScript syntax checks and Node.js unit tests.
- Static page and asset contract tests.
- MongoDB replica-set integration tests for transaction cleanup, owner isolation, concurrent snapshot writes and optimistic roadmap updates.
- Playwright Chromium journeys for core navigation, theme, code analysis, roadmap fallback, exports and sync conflicts.
- axe-core WCAG 2.1 A/AA checks and responsive overflow checks at common phone, tablet and desktop widths.
- GitHub Actions quality workflows and an hourly health-monitoring workflow with incident issue tracking.

Run `npm run check` before submitting changes. Run the relevant browser and integration suites when changing those areas. CI uses test services and mocked API responses for browser journeys; it should not mutate production user accounts.

## Security and privacy

- Never ask for LeetCode passwords, session cookies or access tokens.
- Keep secrets on the server and out of browser bundles.
- Validate usernames and request payloads before persistence or upstream calls.
- Keep private records owner-scoped and never expose password hashes or reset tokens.
- Use bounded caches, timeouts and rate limits around upstream services.
- Keep account export and deletion explicit and user-initiated.
- Review the [Privacy Policy](https://leetmetric-sooty.vercel.app/privacy.html) and [Terms of Use](https://leetmetric-sooty.vercel.app/terms.html).

## Contributing

Focused pull requests are welcome. Please include:
1. Context and the user problem being solved.
2. Reproduction steps for bugs.
3. Relevant test output.
4. Screenshots or a short recording for visual changes.
5. Documentation updates when behavior or limitations change.

Keep the product roadmap and feature claims synchronized with shipped behavior.

## Maintainer

**Naitik Gupta** · [@naitik2043](https://github.com/naitik2043)

## License

MIT. See [LICENSE](LICENSE).

## Disclaimer

LeetMetric is an independent community project and is not affiliated with, endorsed by, or sponsored by LeetCode. LeetCode is a trademark of its respective owner.
