# Vercel API routes

LeetMetric uses Node.js serverless handlers in `api/`. Authenticated workspace routes are rewritten by `vercel.json` to the shared `api/workspace/[...path].js` handler; the route-specific logic lives in `server/workspace/index.js`. This keeps the deployed function surface small while preserving readable route handlers.

## Public endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/leetcode/:username` | Fetch and normalize a public LeetCode profile. Limited to 120 requests per hour per source bucket. Includes cache freshness metadata and may serve a clearly labelled cached snapshot for up to 60 minutes during transient upstream failures. |
| GET | `/api/developer/:platform/:username` | Read-only public Codeforces or GitHub profile overview. Limited to 120 requests per hour per source bucket. Providers are allowlisted; handles are validated; upstream requests have timeouts, an optional Upstash Redis cache, a MongoDB shared-cache fallback and bounded per-instance cache fallback if shared storage is unavailable. |\n| GET | `/api/contests/:platform/:username` | Public Codeforces rating history (`user.rating`) with the latest 100 returned records and descriptive rating-change statistics. Limited to 90 requests per hour per source bucket; cached for five minutes. LeetCode contest data is normalized from its public profile response by the existing profile endpoint. |
| POST | `/api/contact` | Validate and store a contact request. |

Public profile lookups do not require a LeetMetric account. LeetMetric does not request LeetCode passwords, session cookies or access tokens.

## Authentication endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Create an account. |
| POST | `/api/auth/login` | Authenticate and issue a session cookie. |
| POST | `/api/auth/logout` | Clear the current session cookie. |
| GET | `/api/auth/me` | Return the current public account payload, if signed in. |
| POST | `/api/auth/forgot-password` | Request a time-limited password-reset email. |
| POST | `/api/auth/reset-password` | Consume a single-use reset token and update the password. |

Passwords are hashed with bcryptjs. Session tokens are signed and stored in an HttpOnly, SameSite=Lax cookie (Secure in production). Password-reset tokens are random, stored only as SHA-256 hashes, expire and are consumed with a single atomic compare-and-update so concurrent requests cannot reuse a token.

## Authenticated AI endpoint

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/coach` | Send an explicitly consented DSA prompt/code to the configured server-side OpenAI-compatible provider. Optional saved context is off by default; selected saved snapshot/revision records require a separate consent and are returned as evidence references. Requests are authenticated and rate-limited; prompt/response content is not persisted by LeetMetric. |

## Authenticated workspace endpoints

All routes below require a valid LeetMetric session unless noted otherwise.

| Method | Endpoint | Purpose |
|---|---|---|
| GET / POST | `/api/user/profile` | Read or update the account's preferred LeetCode username. |
| DELETE | `/api/user/account` | Permanently delete the account and its owned snapshots, goals, revisions, Code Vault items, integration tickets and saved roadmaps. Requires the exact `DELETE` confirmation, account email and current password. The transaction is followed by a record-count verification receipt. |
| GET | `/api/user/export` | Download a private JSON export of the account profile, snapshots, goals, revisions, roadmaps and owned Code Vault snippets. Supports a CSV workspace format and paginated Code Vault JSON pages through query options. Sensitive authentication material and integration launch tickets are excluded. |
| GET / POST | `/api/analytics/snapshots` | Read private history or upsert today's snapshot for the account's saved profile. History is limited to 180 daily records. |
| GET / POST | `/api/goals` | List goals or create a 7-day / 30-day goal from the latest saved snapshot baseline. |
| DELETE | `/api/goals/:id` | Delete a goal owned by the signed-in account. |
| GET / POST | `/api/revisions` | List or add private revision-queue items for the account's saved profile. |
| PATCH / DELETE | `/api/revisions/:id` | Update or delete a revision item owned by the signed-in account. |
| GET / POST | `/api/roadmaps` | List or save account-synchronized 7/30/90-day roadmaps for the saved LeetCode username. |
| PATCH / DELETE | `/api/roadmaps/:id` | Update title/progress with optimistic version checks, or delete an owned roadmap. |

The single-file JSON account export remains intentionally bounded to a maximum of 200 Code Vault snippets, 3 MB of snippet content and a 4 MB serialized response. Use these alternatives for larger workspaces:

- `GET /api/user/export?format=csv` downloads account details and workspace rows for snapshots (up to 180), goals (up to 100), revisions (up to 100) and roadmaps (up to 20). Code Vault snippet bodies are excluded from this CSV and are exported separately.
- `GET /api/user/export?section=codeVault&limit=10` downloads an owner-scoped Code Vault JSON page. The page size defaults to 10 and accepts 1–50 items. Each response is capped at 2 MB and includes `pagination.hasMore` and `pagination.nextCursor`; pass the cursor unchanged to fetch the next page. Queries use the authenticated owner's `userId` and stable `_id` ordering.
- A single snippet whose serialized record exceeds the per-page byte ceiling returns HTTP 413 with an explanation rather than silently skipping its content.

Export throttles are separate: JSON account export is limited to 3 requests/hour, CSV to 10 requests/hour and Code Vault pages to 60 requests/hour per source bucket. All export responses are private and use `Cache-Control: no-store`.

Workspace records are scoped by authenticated `userId`; snapshots, goals, revisions and roadmaps are also bound to the account's saved LeetCode username where applicable. Resource IDs alone never grant access to another account's data.

Account deletion uses a MongoDB multi-document transaction. The configured MongoDB deployment must support transactions (MongoDB Atlas or a replica-set / sharded deployment); a standalone local MongoDB server is not sufficient for that workflow.

## Operations

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | No-store health check that verifies the MongoDB connection with a database ping. Returns a generic `ok` or `degraded` result and does not disclose connection strings or database details. |
| POST | `/api/integrations/paste` | Create a short-lived, single-use Paste Vault launch ticket for the signed-in user. Requires Paste Vault to be configured separately. |

The hourly GitHub Actions uptime monitor defaults to `https://leetmetric-sooty.vercel.app/api/health`; optionally override it with the repository Actions secret `LEETMETRIC_HEALTHCHECK_URL`. Each probe records privacy-safe status and response latency to the `ops-metrics` branch, which powers `/operations.html`. Failed checks create or update a GitHub issue labelled `ops-alert`; a repository owner, member or collaborator can comment exactly `/ack` to acknowledge it, and a successful check automatically comments on and closes the incident. `OPS_ALERT_WEBHOOK_URL` remains optional. This workflow does not deploy the application.

## Configuration

| Variable | Used by | Notes |
|---|---|---|
| `MONGODB_URI` | Accounts and workspace persistence | MongoDB connection string. |
| `JWT_SECRET` | Authentication | Random secret of at least 32 characters. |
| `RESEND_API_KEY` | Password recovery | Resend API key; required only to send reset emails. |
| `EMAIL_FROM` | Password recovery | Verified Resend sender address. |
| `APP_URL` | Password recovery links | Canonical application URL. |
| `PASTE_APP_URL` | Paste Vault handoff | Origin of the separately deployed Paste Vault application. |
| `UPSTASH_REDIS_REST_URL` | Optional accelerator | Upstash Redis HTTPS REST endpoint; MongoDB provides shared storage if omitted. |
| `UPSTASH_REDIS_REST_TOKEN` | Optional accelerator | Server-side Upstash REST token; never required when using MongoDB shared storage. |

Account routes return a service-unavailable response when required database or authentication configuration is missing. They do not create fake accounts or claim that an email was sent when email delivery is not configured.

When both Upstash variables are present, public profile lookups and workspace/auth/contact routes use an atomic Redis rate-limit script, and normalized LeetCode, Codeforces and GitHub snapshots use namespaced Redis entries with bounded TTLs. When Redis is not configured or unavailable, LeetMetric uses atomic MongoDB counters and expiring MongoDB cache records shared across serverless instances. The bounded process-local limiter is the final fail-open fallback only when shared MongoDB storage is unavailable. Paste Vault launch uses the same shared limiter chain.

## Security controls

- State-changing requests enforce a same-origin check. An explicitly cross-site Fetch Metadata request is rejected when the Origin header is absent.
- Authenticated API responses use `Cache-Control: no-store`.
- Session cookies are HttpOnly, SameSite=Lax and Secure in production.
- Password hashes, reset-token hashes, session values and one-time integration ticket hashes are never included in public user payloads or account exports.
- User input is validated and bounded before database writes or upstream requests.
- Resource reads, updates and deletes include the authenticated owner ID in their database filters.
- Rate-limit keys hash the route bucket and source address before they are sent to the configured shared storage provider (Upstash Redis or MongoDB). Raw IP values are not stored as cache or counter keys.
- Structured operational logs use an allowlist and exclude email addresses, IP addresses, passwords, tokens and request payload contents.
- Never commit `.env`, MongoDB credentials, API keys or production secrets.

## Local quality checks

Run the syntax, API, static-page contract and Node.js test suites:

```bash
npm run check
```

Run the Chromium browser smoke tests:

```bash
npx playwright install chromium
npm run test:e2e
```

GitHub Actions runs both quality commands on pushes and pull requests. Playwright tests mock API responses for the authenticated dashboard export UI and roadmap version-conflict journey; they do not create or modify a live production account. The separate MongoDB integration CI job starts a temporary replica set and tests transaction cleanup, owner isolation, daily snapshot concurrency and optimistic version updates. External provider uptime, password-reset email delivery and the separately deployed Paste Vault application still require environment-specific production checks.
