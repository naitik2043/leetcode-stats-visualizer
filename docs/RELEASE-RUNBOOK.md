# LeetMetric release runbook

This runbook separates source-code delivery, CI validation and deployment. A successful GitHub push is not approval to publish a production release.

## Current release hold

- The current feature release remains on `feat/coach-company-contest-community` and is reviewed through PR #13.
- PR #13 is stacked on PR #12. Merge PR #12 into `main` first; then retarget PR #13 to `main`, verify its merge base and checks, and review the combined diff before merging.
- Git-triggered Vercel deployments are disabled for `feat/coach-company-contest-community` in `vercel.json`. GitHub Actions CI remains enabled.
- Do not run `vercel deploy`, promote a deployment, change production aliases or retry a deployment until the release owner explicitly requests deployment.
- No production deployment is part of the current source-code push.

## Required checks before merge

1. Confirm the PR targets the intended base branch and contains only reviewed commits.
2. Require the GitHub Actions quality workflow to pass: `npm run check`, Playwright browser tests and MongoDB replica-set integration tests.
3. Review the latest desktop/mobile visual-review artifacts. A screenshot artifact is review evidence, not a pixel-diff approval baseline.
4. Recheck authentication, owner isolation, account export/deletion, provider timeouts/rate limits and privacy-consent flows.
5. Confirm the Privacy Policy, Terms, API reference, README and product roadmap describe actual shipped behavior and limitations.
6. Review GitHub contributor/commit attribution and ensure no secrets, account data, provider keys or generated test data are committed.

## Environment and provider readiness

Before a production release, verify required Vercel environment variables for account services (`MONGODB_URI` and a strong `JWT_SECRET`). Configure password-reset email variables only if password recovery is enabled. Configure `AI_API_KEY` and `AI_MODEL` only when AI Coach should be available; keep them server-side and never put them in frontend code. `AI_BASE_URL` is optional. Paste Vault and Redis settings are optional and must match their respective service configuration.

Use Vercel environment-specific settings deliberately. Do not copy preview secrets into production without confirming the intended database, email sender and external application origins.

## Deployment procedure (only after explicit release approval)

1. Confirm the correct production branch and commit SHA.
2. Check Vercel usage/rate-limit status before requesting a build. If the account is still limited, do not repeatedly retry; wait for the limit to reset or make an explicit plan change.
3. Re-enable Git deployments only for the release branch when automatic preview deployment is intentionally desired, or use the approved Vercel promotion workflow.
4. Deploy the reviewed commit to Preview first. Verify public routes, authenticated account flows, database health, optional provider configuration, browser extension handoff and responsive layouts.
5. Promote that exact verified deployment to Production. Record the deployment ID, commit SHA and production alias.
6. Verify `/api/health`, core public lookup, sign-in/account workspace and Operations dashboard. Confirm the live alias points to the intended deployment.

## Rollback

If verification fails, stop further promotions. Reassign the production alias to the last known-good deployment using the Vercel dashboard or approved deployment workflow, then verify `/api/health` and the public application. Record the failed deployment ID, commit SHA, observed symptoms and rollback deployment ID. Do not delete user data or attempt an unreviewed database rollback.

## Explicit non-goals

This runbook does not authorize a merge, production deployment, environment-variable mutation, schema migration or external-provider credential change. Those actions require a separate release decision.
