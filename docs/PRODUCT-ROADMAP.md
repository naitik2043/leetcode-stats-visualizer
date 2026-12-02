# LeetMetric product roadmap

This roadmap is the source of truth for shipped and planned work. A capability is marked shipped only when its user flow, data handling, limitations and relevant automated tests are documented.

## Product principles

- **Accuracy before spectacle:** never present estimates, heuristic output or generated suggestions as official LeetCode metrics.
- **Privacy by default:** never request a LeetCode password, session cookie or browser token.
- **Progressive enhancement:** public profile lookup remains available without an account.
- **Transparent limitations:** missing upstream data stays missing; do not fabricate values.
- **Reviewable delivery:** ship coherent changes with meaningful commits, tests and accurate documentation.

## Shipped capabilities

### Public analytics
- [x] Public LeetCode username lookup and normalized difficulty/submission statistics.
- [x] Public submission activity calendar and current streak when available.
- [x] Contest rating, global ranking, participation and attended-contest history when available.
- [x] Tag-level topic solved counts, with explicit overlap and non-mastery caveats.
- [x] Side-by-side public profile comparison with difficulty, submissions, topic coverage, activity and contest signals.
- [x] Shareable comparison links and CSV export.
- [x] Read-only public developer profile summary for LeetCode, Codeforces and GitHub using public platform endpoints.
- [x] Same-origin developer platform adapter with provider allowlisting, username validation, upstream timeouts, bounded cache, concurrent-request deduplication and Codeforces pacing.
- [x] Bounded process-local cache, request deduplication, input validation and upstream timeouts.

### Personal workspace
- [x] Account registration, login/logout, HttpOnly cookie sessions and password reset token flow.
- [x] Saved LeetCode username and account deletion workflow.
- [x] Private daily profile snapshots with 180-day retention.
- [x] Historical solved-count trend and snapshot table.
- [x] 7-day and 30-day goals measured from saved snapshot baselines.
- [x] Private revision queue and mistake journal with topic, difficulty, mistake type, notes and status.
- [x] Browser-generated profile card export.
- [x] Deterministic 7-day editable practice planner on the dashboard.
- [x] Private Paste Vault handoff using a short-lived one-time token; Paste Vault is a separate application.

### Learning intelligence and product tools
- [x] Shared deterministic intelligence engine for profile normalization, activity windows, recommendations and topic coverage signals.
- [x] Transparent practice foundation index with published equal-weight methodology.
- [x] Evidence-linked practice recommendations and lower solved-count topic candidates.
- [x] Private mistake-pattern summary derived only from the signed-in user's revision records.
- [x] SM-2 spaced-repetition scheduling with due/upcoming/mastered states, bounded intervals, quality ratings and deterministic scheduling tests. Successful recall never auto-declares mastery; users control the mastered state.
- [x] Per-problem practice stopwatch with exact-second persistence when stopped, plus due/upcoming/mastered queue filters.
- [x] Optional user-recorded attempts-before-acceptance and time-spent metadata, validated and aggregated only from the owner's private revision items.
- [x] Personalized 7-day, 30-day and 90-day roadmap generator.
- [x] Browser-local roadmap completion tracking and JSON export.
- [x] Account-synchronized roadmap persistence, owner-scoped CRUD, optimistic version checks and conflict-safe progress updates.
- [x] Multilingual static code review lab for C++, Java, Python, JavaScript and C.
- [x] Interview preparation self-assessment combining DSA signals with user-entered ratings.
- [x] Progress report preview with JSON and CSV export, printable layout and private history when authorized.
- [x] Conservative next-milestone pace estimate, shown only with at least 7 days of positive net change in saved snapshots.
- [x] Light/dark theme, responsive layouts, public feature index and product documentation.
- [x] GitHub Actions syntax, unit-test, static page-contract and Playwright browser smoke-test workflow.
- [x] MongoDB replica-set integration CI for account deletion transactions, owner isolation, concurrent daily snapshot upserts and roadmap optimistic concurrency.
- [x] Account export alternatives: formula-safe workspace CSV and cursor-paginated Code Vault JSON chunks with a 2 MB page ceiling.
- [x] Authenticated dashboard E2E for account JSON, CSV and Code Vault chunk downloads, plus roadmap cloud-sync conflict E2E.
- [x] Automated axe-core WCAG 2.1 A/AA scans and mobile/tablet/desktop horizontal-overflow checks on core public pages.

## Known limitations

- LeetMetric relies on LeetCode's public GraphQL endpoint; it is not a guaranteed, versioned commercial API and may return partial data or change fields.
- Public profile calendar entries are submission counts, not unique accepted problems, exact study time or complete attempt-level histories.
- The topic intelligence engine uses tag-level solved counts as directional coverage signals. Tag categories overlap and do not establish mastery.
- First-attempt success, retries per problem and time-to-solve cannot be reliably inferred from the current public profile response. LeetMetric therefore offers optional manual fields in the private revision journal; their aggregate reflects only the problems the user records and is not a complete account-wide rate.
- The practice foundation index measures a deliberately small set of observable signals. It is not a hiring prediction or a validated interview-readiness score.
- The roadmap generator creates an editable study outline, not a verified list of LeetCode problem URLs. Completion can be stored locally or synchronized to the signed-in account when the saved profile matches.
- The revision timer records exact elapsed seconds for the current dashboard session and persists them when the user stops the timer. An active timer is not restored after the page is closed or refreshed; automatic LeetCode submission capture is not implemented. Successful SM-2 ratings schedule another review but do not automatically label a problem mastered.
- The Code Review Lab is static pattern matching. It is not an AST-based compiler, AI reviewer, execution sandbox, complexity proof or correctness verifier.
- Interview preparation self-ratings are user-entered and stored in the current browser.
- Progress exports include private snapshots only when the signed-in account has saved the selected username.
- MongoDB now provides atomic rate-limit counters and TTL-backed shared profile-cache records across serverless instances when the configured database is reachable. Optional Upstash Redis can accelerate the same paths; if Redis is absent or unavailable, the handlers use MongoDB, then bounded process-local fallbacks only when shared storage is unavailable. Cache keys are SHA-256 digests, payloads are capped at 512 KB and records expire automatically.
- The frontend remains static HTML/CSS/Vanilla JavaScript with Vercel Node.js functions. React/Vite and an Express service are not part of the current implementation.
- Codeforces API calls are subject to the platform’s documented request-frequency limit; the serverless adapter adds per-instance pacing and caching, but cannot guarantee a global request schedule across separate serverless instances. GitHub public REST requests are subject to unauthenticated rate limits.
- GitHub language and star totals use a bounded recent repository sample (up to 100 owner repositories), not all repositories.
- Codeforces/GitHub username lookups do not prove that those profiles belong to the same person as the LeetCode profile. Codeforces contest history is capped to the latest 100 rating updates; GitHub language/star totals use up to 100 owner repositories and are explicitly sample-based.
- AI Coach saved context is opt-in per category and per request. It includes only the latest saved snapshot and/or up to five recently updated private revision records for the saved LeetCode handle. User-authored revision notes are untrusted prompt data and may contain personal text; the UI requires separate consent before provider transmission. Codeforces contest history is capped to the latest 100 rating updates; GitHub language/star totals use up to 100 owner repositories and are explicitly sample-based.
- The Paste Vault integration requires PASTE_APP_URL, shared MongoDB configuration and its own deployment.

## Planned work

### P1 — Reliability and durable learning
- [x] Add cache freshness metadata and visibly label stale cached snapshots across public profile views.
- [x] Persist generated roadmaps and completion data to authenticated accounts, with owner-scoped CRUD and version increments.
- [x] Add optional user-recorded attempts-before-acceptance and time-spent fields to private revision entries, with owner-scoped validation and privacy controls.
- [x] Add a private account JSON export for the main workspace data and post-deletion record-count verification.
- [x] Add chunked exports for large Code Vault libraries and a portable CSV workspace export; each Code Vault page is owner-scoped and capped at 2 MB.
- [x] Add Playwright Chromium smoke tests for global navigation/theme, browser-only code analysis and roadmap generation/local fallback.
- [x] Expand browser coverage to authenticated dashboard export flows and roadmap cloud-sync conflict handling using mocked API responses; live production account mutation remains outside this browser suite.
- [x] Add automated WCAG 2.1 A/AA accessibility scans and responsive viewport-overflow checks for 360px, 390px, 768px, 1024px and 1440px.
- [x] Capture deterministic desktop and mobile screenshots of six core product routes as GitHub Actions review artifacts (14-day retention).
- [ ] Add screenshot pixel-diff regression with manually reviewed and approved per-browser baselines.
- [x] Add a no-store database health endpoint and structured, allowlisted operational events that exclude account data and secrets.
- [x] Add an hourly GitHub Actions health monitor for the canonical production health endpoint, with an optional endpoint override and webhook alert secret. It becomes active from the default branch after the release is merged.
- [x] Add a public Operations dashboard with live database health, hourly historical latency/status, 24-hour success summaries and open incident visibility.
- [x] Persist sanitized health records in a separate non-deploying Git branch; create/update GitHub issue incidents, accept maintainer `/ack` comments, and close incidents automatically after a successful recovery check.
- [x] Add atomic MongoDB-backed distributed rate limiting and expiring shared profile-cache storage, avoiding a required third-party Redis service.
- [x] Add optional Upstash Redis acceleration for rate limiting and shared profile caching, with MongoDB as the shared fallback and bounded in-memory limiting as the final fail-open path.

### P2 — AI-assisted learning and interview preparation
- [x] Add an authenticated, consent-gated server-side AI DSA Coach with configurable OpenAI-compatible provider and Socratic hints. It responds to explicit user prompts and does not automatically read private analytics or revisions.
- [x] Add optional, separately consented context-sharing that uses only the selected latest saved profile snapshot and/or up to five recent private revision entries, with exact evidence references and an AI-generated label. Unselected record types are not queried or sent.
- [x] Add AI explanations with citations to the exact selected stored snapshot/revision references and a visible AI-generated label; the feature distinguishes public-profile snapshot metrics from user-reported revision fields.
- [ ] Add verified problem test execution in an isolated sandbox; requires separately provisioned sandbox infrastructure and must never run untrusted code in the main API process.
- [x] Add timed browser-local mock interview practice with original prompts, structured answer notes, a deterministic self-review rubric, recent-session history and JSON export. This does not claim AI evaluation.
- [x] Add private user-curated company/role preparation packs with problem status tracking and export. These are not official employer question banks.
- [ ] Add official company-specific question collections only with a maintained, licensed or otherwise reliable question data source.

### P3 — Developer ecosystem
- [x] Extend the Codeforces/GitHub public profile overview with source-attributed Codeforces rated-contest history (latest 100 records) and a bounded GitHub owner-repository sample with language, star and recent-project summaries.
- [ ] Add CodeChef, AtCoder and GeeksforGeeks integrations where stable public APIs or permitted data sources exist.
- [x] Add GitHub ownership verification using a short-lived public-bio challenge, plus explicit opt-in publication and unpublish controls. LeetCode and Codeforces usernames remain public lookups, not verified ownership.
- [x] Build a unified developer profile with per-platform source attribution and duplicate-safe reporting: platform solved totals remain separate and are never summed because there is no shared canonical problem identifier across providers. Exact cross-platform problem deduplication remains unavailable.
- [x] Add an opt-in, minimal verified-GitHub leaderboard with explicit publication and unpublish controls.
- [ ] Add public challenges, posts, comments and direct messages only after moderation, reporting and privacy controls are designed.

### Platform evolution
- [ ] Migrate the static frontend to React + Vite in incremental route-sized steps after parity tests exist.
- [x] Evaluate an Express service: retain the current Vercel serverless API because the product has no separate API runtime or background-job requirement that justifies another deployment surface.
- [ ] Add API versioning and shared service contracts before introducing multiple frontends; there is currently one static frontend and one serverless API surface.
- [x] Keep deployment and production release steps explicit. A release runbook documents the completed PR #12 → PR #13 merge sequence, CI gates, environment checks, manual promotion and rollback; Git-triggered Vercel deployments remain disabled for main and both feature branches until the production release is explicitly approved.

## Deliberately deferred until prerequisites are met

These items remain unchecked on purpose. They are not represented as shipped because the repository does not yet have the required external data rights, isolated infrastructure, approved visual baselines or product controls.

- **Visual pixel-diff regression:** existing Playwright screenshots are review artifacts, not manually approved browser/OS-specific baselines. Add pixel diffs only after maintainers review and commit deterministic baselines for the supported CI browser and viewport matrix.
- **Untrusted-code execution:** do not execute submitted code in a Vercel function or the application database/API runtime. This requires a separately provisioned isolated execution service with per-run CPU/memory/time limits, network egress restrictions, disposable filesystems, queue controls and abuse monitoring.
- **Official company question banks:** company preparation packs are user-curated. Do not ingest or redistribute employer interview banks until a licensed or otherwise reliable source and its reuse terms are documented.
- **Additional coding platforms:** CodeChef, AtCoder and GeeksforGeeks integrations remain deferred until a stable, permitted data contract and acceptable rate-limit policy are verified. Avoid scraping private/internal endpoints or presenting community proxies as official sources.
- **Social features:** public challenges, posts, comments and direct messages require user reporting, moderation queues, block/mute controls, abuse response ownership and retention rules. The current opt-in verified leaderboard is intentionally read-only.
- **Frontend framework migration:** keep the existing static HTML/CSS/JavaScript architecture until route-by-route parity tests and a migration plan exist. A framework rewrite is not a quality improvement by itself.
- **API versioning:** introduce versioned endpoints and shared contracts when a second frontend/client or a compatibility requirement exists; today there is one first-party static frontend.

## Release acceptance checklist

Every release should pass:

1. npm run check and relevant unit/integration tests.
2. Loading, empty, invalid-input, unauthorized, rate-limit, timeout and upstream-error states.
3. Keyboard navigation, visible focus, accessible labels and reduced-motion behavior.
4. Dark and light theme checks.
5. Responsive checks around 360px, 390px, 768px, 1024px and 1440px.
6. No secrets, LeetCode credentials, reset tokens or private session data in frontend code or logs.
7. Documentation that distinguishes shipped behavior from planned work.
8. No production deployment unless explicitly requested.


## Shipped follow-on release: coach, contest and community foundations

- [x] Authenticated, rate-limited AI DSA Coach endpoint using a server-side OpenAI-compatible provider configuration.
- [x] Private company preparation packs with owner-scoped CRUD and optimistic concurrency.
- [x] LeetCode/Codeforces contest history analysis with transparent descriptive metrics.
- [x] GitHub profile ownership verification using expiring public-bio challenge tokens.
- [x] Opt-in verified public leaderboard with minimal public fields and unpublish support.
- [x] Chrome Manifest V3 quick capture from a LeetCode problem page into the dashboard revision form.

Boundaries: the AI Coach requires provider configuration and does not execute code; company packs are user-curated, not official company question banks; the extension captures only the current problem page's title/URL/difficulty; the public leaderboard is opt-in and uses saved profile snapshots. Community posts, direct messages and comments remain out of scope until abuse reporting and moderation are designed.
