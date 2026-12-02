<h1 align="center">LeetMetric</h1>
<p align="center"><strong>DSA Performance Intelligence & Developer Progress Workspace</strong></p>
<p align="center">Turn coding activity into measurable progress, clearer practice priorities and better revision habits.</p>

<p align="center">
  <a href="https://leetmetric-sooty.vercel.app"><strong>Live application</strong></a> ·
  <a href="https://github.com/naitik2043/leetmetric"><strong>Source code</strong></a> ·
  <a href="docs/PRODUCT-ROADMAP.md"><strong>Product roadmap</strong></a> ·
  <a href="api/README.md"><strong>API reference</strong></a>
</p>

<p align="center">
  <img alt="Quality checks" src="https://github.com/naitik2043/leetmetric/actions/workflows/quality.yml/badge.svg?branch=main">
  <img alt="Uptime monitor" src="https://github.com/naitik2043/leetmetric/actions/workflows/health-monitor.yml/badge.svg?branch=main">
  <img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-green.svg">
  <img alt="Frontend" src="https://img.shields.io/badge/Frontend-Vanilla%20JavaScript-yellow">
  <img alt="Backend" src="https://img.shields.io/badge/Backend-Node.js%20%2F%20Vercel-339933">
  <img alt="Database" src="https://img.shields.io/badge/Database-MongoDB-47A248">
</p>

## Product Preview

Explore the main workspace and the analytics view in the live application.

### Dashboard — Personal DSA Workspace

<p align="center">
  <a href="https://leetmetric-sooty.vercel.app/dashboard.html">
    <img src="assets/images/Dashboard.png" alt="LeetMetric dashboard showing the personal DSA progress workspace" width="100%">
  </a>
</p>

### Performance Intelligence — Analytics & Practice Insights

<p align="center">
  <a href="https://leetmetric-sooty.vercel.app/intelligence.html">
    <img src="assets/images/Performance%20Intelligence.png" alt="LeetMetric performance intelligence analytics and practice insights" width="100%">
  </a>
</p>

> LeetMetric is an independent learning and analytics project. It is not affiliated with, endorsed by, or sponsored by LeetCode.

---

## Overview

LeetMetric is an analytics-led workspace for developers who want to understand their DSA practice, identify areas to revisit and build a more consistent preparation routine.

It combines public coding-profile data with private, account-owned learning records. The application separates **platform data**, **user-entered practice history** and **derived learning signals**. Recommendations are designed to be explainable and actionable—not to predict hiring outcomes or claim mastery.

### What you can do

| Workspace | Capabilities |
|---|---|
| **Profile analytics** | Look up public LeetCode statistics, difficulty distribution, submission activity, available contest information and topic-level signals. |
| **Profile comparison** | Compare two public LeetCode profiles, inspect differences and export comparison data. |
| **Performance intelligence** | Review a transparent practice index, topic-coverage candidates and evidence-linked recommendations. |
| **Personal progress** | Save daily profile snapshots, track 7-day and 30-day goals, and review historical solved-count trends. |
| **DSA revision** | Maintain a private mistake journal, schedule SM-2 reviews, filter due/upcoming/mastered items and time practice sessions. |
| **Roadmaps** | Generate editable 7-day, 30-day and 90-day topic plans, save progress locally or sync it to an account. |
| **Interview preparation** | Use a preparation self-assessment and practice original prompts in a timed mock-interview workspace. |
| **Code Review Lab** | Run browser-based static pattern checks for C++, Java, Python, JavaScript and C. Submitted code is not executed. |
| **AI DSA Coach** | Get guided explanations, hints, debugging suggestions and complexity discussions through a consent-gated AI endpoint. |
| **Company Prep Kits** | Create private, user-curated role/company problem packs, track progress and export them. |
| **Developer profile** | View public LeetCode, Codeforces and GitHub information with source-specific boundaries. |
| **Verified community** | Verify GitHub profile ownership and optionally publish a minimal profile to the leaderboard. |
| **Quick capture extension** | Send the LeetCode problem currently open in Chrome to a prefilled private revision form. |
| **Reports and operations** | Export progress data and inspect service health, uptime history and public incident status. |

### Explore LeetMetric

| Page | Route |
|---|---|
| Public profile lookup | [Home](https://leetmetric-sooty.vercel.app/) |
| Dashboard | [Dashboard](https://leetmetric-sooty.vercel.app/dashboard.html) |
| Compare profiles | [Compare](https://leetmetric-sooty.vercel.app/compare.html) |
| Performance intelligence | [Intelligence](https://leetmetric-sooty.vercel.app/intelligence.html) |
| DSA roadmap | [Roadmap](https://leetmetric-sooty.vercel.app/roadmap.html) |
| Code Review Lab | [Code Lab](https://leetmetric-sooty.vercel.app/code-lab.html) |
| Interview readiness | [Readiness](https://leetmetric-sooty.vercel.app/readiness.html) |
| Mock interview | [Mock Interview](https://leetmetric-sooty.vercel.app/mock-interview.html) |
| Progress reports | [Reports](https://leetmetric-sooty.vercel.app/reports.html) |
| Developer profile | [Developer Profile](https://leetmetric-sooty.vercel.app/developer-profile.html) |
| AI DSA Coach | [AI Coach](https://leetmetric-sooty.vercel.app/coach.html) |
| Company Prep Kits | [Company Prep](https://leetmetric-sooty.vercel.app/company-prep.html) |
| Contest intelligence | [Contest Intelligence](https://leetmetric-sooty.vercel.app/contest-intelligence.html) |
| Verified community | [Community](https://leetmetric-sooty.vercel.app/community.html) |
| Operations | [Operations](https://leetmetric-sooty.vercel.app/operations.html) |
| Features and FAQ | [Features](https://leetmetric-sooty.vercel.app/features.html) · [FAQ](https://leetmetric-sooty.vercel.app/faq.html) |

---

## Feature details

### Public coding analytics

- Public LeetCode profile lookup without requesting a LeetCode password, session cookie or access token.
- Solved totals and Easy / Medium / Hard distribution.
- Accepted submissions, total submissions, acceptance rate and global ranking when supplied by the upstream profile response.
- Submission activity calendar, active days and streak information when available.
- Contest rating, rank, participation and history when available.
- Topic/tag-level solved counts, with overlapping tags treated as separate coverage signals.
- Cache freshness metadata and a labelled cached-snapshot fallback during transient upstream failures.

### Learning intelligence and revision

- A shared deterministic intelligence engine for normalized profile data, activity windows, topic coverage and recommendations.
- An equal-weight practice foundation index covering problem volume, difficulty balance, topic breadth and recent consistency.
- Recommendations that reference available profile signals rather than claiming to prove mastery.
- Private revision items with topic, difficulty, mistake category, notes and review status.
- SM-2 spaced-repetition scheduling with recall-quality ratings, due/upcoming/mastered filters and calculated review intervals.
- A per-problem stopwatch that persists elapsed seconds when stopped.
- Optional attempts-before-acceptance and manual time-spent fields for user-recorded practice.

### Roadmaps, reports and interview practice

- Editable topic plans for 7, 30 and 90 days.
- Local roadmap progress and authenticated account synchronization with version checks.
- Private daily profile snapshots retained for up to 180 days.
- 7-day and 30-day goals based on saved snapshot baselines.
- JSON and CSV workspace exports, printable progress reports and browser-generated profile cards.
- Interview-readiness self-assessment combining disclosed DSA signals with user-entered ratings.
- Timed mock interviews using original prompts, structured notes and a deterministic five-dimension self-review rubric.

### AI DSA Coach

The AI Coach provides Socratic hints, concept explanations, debugging guidance, complexity discussions and edge-case suggestions.

- Requests require an authenticated LeetMetric session and explicit consent before the submitted prompt or code is sent to the configured AI provider.
- Saved context is off by default. A separate per-request consent is required before including the latest saved profile snapshot and/or up to five private revision entries.
- Responses include references to selected saved evidence where applicable and are visibly labelled AI-generated.
- User code is reviewed as text; the application does not execute it or claim that it has been tested.
- Provider credentials remain server-side and are never embedded in browser JavaScript.

**Production configuration:** the deployed application uses Vercel OIDC authentication with Vercel AI Gateway and the <code>nvidia/nemotron-3.5-lightning-free</code> model. The model was listed with $0 input and output token pricing when configured. Free-model availability, rate limits and provider policies can change. A standalone <code>AI_API_KEY</code> is not required for the Vercel OIDC production path; it remains an optional Bring Your Own Key (BYOK) setting for other providers or local development.

### Developer identity and community

- Public LeetCode, Codeforces and GitHub profile lookups are displayed as separate platform records.
- Codeforces contest history includes the latest 100 rating updates where available.
- GitHub language and repository summaries use a bounded sample of up to 100 owner repositories.
- GitHub ownership verification uses a short-lived challenge in the user's public GitHub profile bio.
- Publishing to the community leaderboard is a separate, explicit opt-in action and can be reversed through unpublish controls.
- The community feature is a minimal verified directory/leaderboard—not a social network.

### Chrome quick capture

The Manifest V3 extension detects the current LeetCode problem title, canonical URL and best-effort difficulty after the user opens the extension. It then opens the LeetMetric dashboard with a prefilled revision form.

The extension is installed manually as an unpacked extension; it is not represented as published in the Chrome Web Store. It does not read LeetCode submissions, code editor contents, cookies or account credentials.

---

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js serverless functions on Vercel |
| Database / ODM | MongoDB, Mongoose |
| Authentication | bcryptjs, jsonwebtoken, HttpOnly cookies |
| LeetCode data | Public LeetCode GraphQL endpoint |
| Developer data | Codeforces public API, GitHub REST API |
| AI | Vercel AI Gateway, Vercel OIDC, OpenAI-compatible chat completions |
| Email recovery | Resend (optional; requires a verified sender) |
| Shared cache / rate limiting | MongoDB; optional Upstash Redis accelerator |
| Browser extension | Chrome Manifest V3 |
| Testing | Node.js built-in test runner, Playwright, axe-core |
| CI / monitoring | GitHub Actions |
| Hosting | Vercel |

## Architecture

    Browser: static HTML, CSS and Vanilla JavaScript
      |
      +--> Vercel Node.js serverless API
              |
              +--> LeetCode public GraphQL
              +--> Codeforces public API
              +--> GitHub REST API
              +--> MongoDB (accounts, snapshots, goals, revisions, roadmaps)
              +--> Optional Upstash Redis cache/rate-limit accelerator
              +--> Vercel AI Gateway (consent-gated AI requests)
              +--> Resend (optional password-recovery email)

The public profile and developer lookups are read-only upstream requests. Authenticated workspace data is stored in MongoDB and scoped to the signed-in account. The deterministic intelligence engine and Code Review Lab run in the browser; the Code Review Lab does not execute submitted code.

## Repository structure

    leetmetric/
    ├── .github/workflows/     # Quality CI, uptime monitoring and incident acknowledgement
    ├── api/                   # Vercel serverless API entrypoints and API reference
    ├── assets/
    │   ├── css/               # Shared and page-specific styles
    │   ├── js/                # Browser modules and intelligence engine
    │   └── images/            # Favicon and preview artwork
    ├── docs/                  # Product roadmap and release runbook
    ├── extension/             # Chrome Manifest V3 quick-capture extension
    ├── pages/                 # Static public and application pages
    ├── scripts/               # Local and CI utilities
    ├── server/
    │   ├── models/            # Mongoose models
    │   └── workspace/         # Authenticated workspace route logic
    ├── tests/
    │   ├── contracts/         # Static page, asset and product contracts
    │   ├── e2e/                # Playwright browser journeys
    │   ├── integration/       # MongoDB replica-set integration tests
    │   └── unit/               # Node.js unit tests
    ├── .env.example
    ├── package.json
    ├── playwright.config.js
    └── vercel.json

---

## Getting started

### Prerequisites

- Node.js 22 or later (the GitHub Actions quality workflow uses Node.js 24).
- npm.
- MongoDB Atlas or a local MongoDB replica set. Account deletion uses MongoDB transactions; a standalone MongoDB server is not sufficient for that workflow.
- Vercel CLI for local serverless development.

### 1. Clone the repository

    git clone https://github.com/naitik2043/leetmetric.git
    cd leetmetric

### 2. Install dependencies

    npm install
    npm install --global vercel

### 3. Create your local environment file

macOS / Linux:

    cp .env.example .env

Windows PowerShell:

    Copy-Item .env.example .env

Open <code>.env</code> and configure the values required by the services you intend to use. Do not commit this file.

### 4. Start the local application

    npm run dev

Vercel CLI starts the local application and serverless API routes. Open the local URL printed in the terminal.

Public LeetCode profile lookup can be used without an account. Account registration, snapshots, goals, revisions, roadmaps and other private workspace features require a working MongoDB connection and a strong <code>JWT_SECRET</code>.

---

## Environment variables

The repository includes a blank template in [<code>.env.example</code>](.env.example). Configure only the services you need.

| Variable | Required for | Description |
|---|---|---|
| <code>MONGODB_URI</code> | Account and workspace features | MongoDB connection string. Use Atlas or a replica-set deployment for transaction-backed account deletion. |
| <code>JWT_SECRET</code> | Authentication | Random signing secret of at least 32 characters. |
| <code>RESEND_API_KEY</code> | Password recovery | Resend API key. Needed only when password-reset email delivery is enabled. |
| <code>EMAIL_FROM</code> | Password recovery | Sender identity verified with Resend. |
| <code>APP_URL</code> | Password recovery links | Canonical application origin; production uses the LeetMetric Vercel domain. |
| <code>PASTE_APP_URL</code> | Paste Vault integration | Origin of the separately deployed Paste Vault application. |
| <code>AI_MODEL</code> | AI Coach | Model identifier accepted by the configured OpenAI-compatible endpoint. Production default: <code>nvidia/nemotron-3.5-lightning-free</code>. |
| <code>AI_BASE_URL</code> | AI Coach | OpenAI-compatible API base URL. Vercel AI Gateway: <code>https://ai-gateway.vercel.sh/v1</code>. |
| <code>AI_API_KEY</code> | Optional AI BYOK | Optional server-side provider key for local development or a non-OIDC provider. Not needed by the production Vercel OIDC path. |
| <code>UPSTASH_REDIS_REST_URL</code> | Optional cache accelerator | Upstash Redis HTTPS REST endpoint. MongoDB remains the shared fallback. |
| <code>UPSTASH_REDIS_REST_TOKEN</code> | Optional cache accelerator | Server-side Upstash REST token. Never expose it in browser code. |

On Vercel, enable project OIDC token generation so the runtime can provide <code>VERCEL_OIDC_TOKEN</code> to server-side functions. Do not create a browser variable or commit a manually copied OIDC token. Local development does not automatically have the production Vercel identity; configure a server-side <code>AI_API_KEY</code>, <code>AI_MODEL</code> and, when necessary, <code>AI_BASE_URL</code> to use your own compatible provider locally.

Generate a strong session secret with:

    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

---

## API overview

The API is grouped into public lookups, authentication, private workspace operations and opt-in product integrations.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | <code>/api/health</code> | Public | No-store service and MongoDB health check. |
| GET | <code>/api/leetcode/:username</code> | Public | Normalized public LeetCode profile analytics. |
| GET | <code>/api/developer/:platform/:username</code> | Public | Public Codeforces or GitHub developer overview. |
| GET | <code>/api/contests/:platform/:username</code> | Public | Codeforces rated-contest history and descriptive statistics. LeetCode contest data comes from the public profile response. |
| GET | <code>/api/community</code> | Public | Opt-in verified community leaderboard. |
| POST | <code>/api/contact</code> | Public | Validate and store a contact request. |
| POST | <code>/api/auth/signup</code> | Public | Create a LeetMetric account. |
| POST | <code>/api/auth/login</code> | Public | Authenticate and issue a session cookie. |
| POST | <code>/api/auth/logout</code> | Session | Clear the active session. |
| GET | <code>/api/auth/me</code> | Session | Read the current account payload. |
| POST | <code>/api/auth/forgot-password</code> | Public | Request a time-limited reset email. |
| POST | <code>/api/auth/reset-password</code> | Public | Consume a single-use reset token. |
| POST | <code>/api/coach</code> | Session + consent | Submit an AI coaching request. |
| GET / POST | <code>/api/company-packs</code> | Session | List or create private company/role packs. |
| PATCH / DELETE | <code>/api/company-packs/:id</code> | Session | Update or delete an owned pack. |
| POST | <code>/api/community</code> | Session | Start GitHub verification, verify ownership, publish or unpublish a profile. |
| GET / POST | <code>/api/user/profile</code> | Session | Read or update the saved LeetCode username. |
| DELETE | <code>/api/user/account</code> | Session + confirmation | Delete the account and its owned workspace records. |
| GET | <code>/api/user/export</code> | Session | Export private workspace data as JSON, CSV or paginated Code Vault data. |
| GET / POST | <code>/api/analytics/snapshots</code> | Session | Read or save daily profile snapshots. |
| GET / POST | <code>/api/goals</code> | Session | List or create private goals. |
| DELETE | <code>/api/goals/:id</code> | Session | Delete an owned goal. |
| GET / POST | <code>/api/revisions</code> | Session | List or create private revision items. |
| PATCH / DELETE | <code>/api/revisions/:id</code> | Session | Update or delete an owned revision item. |
| GET / POST | <code>/api/roadmaps</code> | Session | List or save account-synchronized roadmaps. |
| PATCH / DELETE | <code>/api/roadmaps/:id</code> | Session | Update progress/title or delete an owned roadmap. |
| POST | <code>/api/integrations/paste</code> | Session | Create a short-lived Paste Vault handoff ticket. |

See [<code>api/README.md</code>](api/README.md) for detailed request behavior, validation, limits, export formats, cache handling and security controls.

---

## Quality checks and tests

Run the syntax, static contract and Node.js unit-test suites:

    npm run check

Run Playwright browser tests:

    npx playwright install chromium
    npm run test:e2e

Run MongoDB replica-set integration tests:

    npm run test:integration

The integration suite requires a replica-set MongoDB test database. The GitHub Actions workflow provisions a temporary MongoDB replica set automatically.

### Continuous integration

The [Quality checks workflow](.github/workflows/quality.yml) runs on pushes to <code>main</code> and <code>feat/**</code> branches and on pull requests targeting <code>main</code>. It performs:

1. JavaScript syntax checks and Node.js unit/static contract tests.
2. Playwright Chromium browser journeys, including accessibility and responsive-layout checks.
3. MongoDB replica-set integration tests for transactions, ownership isolation and concurrency behavior.

The [Uptime health monitor](.github/workflows/health-monitor.yml) runs hourly. It checks the production health endpoint, records privacy-safe operational metrics on the non-deploying <code>ops-metrics</code> branch and creates or updates an incident issue when a health check fails. The monitor does not deploy the application.

---

## Security and privacy

- Public profile lookups do not require LeetCode credentials.
- Passwords are hashed with bcryptjs; sessions use HttpOnly, SameSite=Lax cookies and Secure cookies in production.
- Password-reset tokens and one-time integration tickets are stored as hashes and are not exposed in user payloads.
- Private workspace records are filtered by the authenticated owner and, where applicable, the saved LeetCode username.
- State-changing API requests enforce same-origin checks; authenticated responses use <code>Cache-Control: no-store</code>.
- Request input is validated and bounded. Upstream calls use timeouts, caching and rate limits.
- Operational logs are structured to avoid recording passwords, tokens, email addresses, IP addresses or request payload contents.
- Account export and deletion are explicit user actions. Account deletion uses a MongoDB transaction and returns a record-count verification result.
- AI prompt/code transmission requires explicit per-request consent. Sharing saved profile/revision context requires separate consent.
- The Chrome extension uses only the active-tab and scripting permissions described in [the extension guide](extension/README.md).

Never commit <code>.env</code>, database credentials, provider keys, reset tokens, session values or production data. Review the [Privacy Policy](https://leetmetric-sooty.vercel.app/privacy.html) and [Terms of Use](https://leetmetric-sooty.vercel.app/terms.html) before using the hosted service.

---

## Data integrity and known limitations

LeetMetric deliberately distinguishes **provider-returned data**, **user-entered records** and **derived indicators**.

- **LeetCode upstream data:** the public GraphQL endpoint is not a guaranteed versioned API. Fields may be partial, unavailable or change without notice.
- **Freshness:** lookups use bounded caching and may return a clearly labelled stale cached snapshot during temporary provider failures.
- **Activity calendar:** calendar values count submissions; they are not unique accepted problems, total study time or a complete attempt history.
- **Topic coverage:** tags overlap. A lower solved count can be a practice candidate, but it does not prove weak mastery.
- **Practice index:** a limited learning signal based on observable inputs—not an employer score, hiring prediction or validated readiness assessment.
- **Roadmaps:** generated topic outlines are editable suggestions, not curated or verified lists of problem URLs.
- **Code Review Lab:** static browser-side heuristics, not an AST compiler, AI reviewer, execution sandbox, correctness proof or complexity guarantee.
- **Mock interviews:** original practice prompts and deterministic self-review, not an AI evaluation or a measure of real interview performance.
- **Attempts and time:** public profile data does not reliably expose per-problem retries or time-to-solve. Optional attempts and manual durations are user-reported. The stopwatch stores elapsed seconds when stopped; an active timer is not restored after refresh and submissions are not captured automatically.
- **Developer identity:** Codeforces and GitHub username lookups do not prove that the profiles belong to the same person as a LeetCode account. GitHub ownership is only established through the separate verification challenge. GitHub repository summaries sample up to 100 owner repositories.
- **Contest history:** Codeforces rated-contest history is capped at the latest 100 records; upstream rate limits and availability apply.
- **Company packs:** packs are created by users and are not official employer question banks.
- **Community:** the shipped community feature is an opt-in verified directory/leaderboard. Posts, comments and direct messages are not included.
- **Chrome extension:** manual unpacked installation; best-effort difficulty extraction; no automatic submission tracking and no Chrome Web Store listing.
- **AI provider:** zero-priced model availability and rate limits depend on Vercel AI Gateway and its upstream model provider.
- **Optional services:** password recovery requires a verified Resend sender; Paste Vault is a separate application and must be configured independently.

These limits are part of the product contract. Missing data should remain missing; it must not be silently converted into zero or presented as a verified fact.

---

## Deployment and operations

LeetMetric is hosted on Vercel. Production environment configuration is managed in Vercel Project Settings and must remain server-side. Git-triggered production deployments are deliberately controlled; a source merge or passing CI run alone is not a production release approval.

For release validation, production promotion and rollback procedures, see [the release runbook](docs/RELEASE-RUNBOOK.md). For scheduled health checks and incident handling, see the [Operations page](https://leetmetric-sooty.vercel.app/operations.html) and the [health-monitor workflow](.github/workflows/health-monitor.yml).

---

## Contributing

Contributions and focused pull requests are welcome.

1. Create a branch from <code>main</code>.
2. Keep the change focused and describe the user problem it solves.
3. Add or update relevant unit, contract, browser or integration tests.
4. Update documentation when behavior, configuration or limitations change.
5. Run the applicable checks and include the results in the pull request.
6. For visual changes, include desktop and mobile screenshots.

Please do not include secrets, personal account records, production data or unlicensed question collections. Keep feature claims synchronized with the shipped implementation and [product roadmap](docs/PRODUCT-ROADMAP.md).

## Maintainer

**Naitik Gupta**  
Project maintainer · [GitHub profile](https://github.com/naitik2043)

## License

This project is licensed under the [MIT License](LICENSE).

## Disclaimer

LeetMetric is an independent community project and is not affiliated with, endorsed by, or sponsored by LeetCode. LeetCode is a trademark of its respective owner.
