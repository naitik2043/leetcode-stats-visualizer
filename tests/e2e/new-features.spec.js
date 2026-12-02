const { test, expect } = require("@playwright/test");

async function interceptPrivateApis(page) {
  await page.route("**/api/**", (route) => route.fulfill({
    status: 401,
    contentType: "application/json",
    body: JSON.stringify({ error: "Sign in to use this feature." })
  }));
}

test("AI DSA Coach exposes guided prompt controls and explicit provider consent", async ({ page }) => {
  await interceptPrivateApis(page);
  await page.goto("/coach.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#coach-form")).toBeVisible();
  await expect(page.locator("#coach-question")).toBeVisible();
  await expect(page.locator("#coach-code")).toBeVisible();
  await expect(page.locator("#coach-consent")).toBeVisible();
  await expect(page.locator("#coach-context-snapshot")).toBeVisible();
  await expect(page.locator("#coach-context-revisions")).toBeVisible();
  await expect(page.locator("#coach-context-consent")).toBeVisible();
});

test("AI DSA Coach requires separate consent before selected private context is submitted", async ({ page }) => {
  await interceptPrivateApis(page);
  let coachRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/coach") coachRequests += 1;
  });
  await page.goto("/coach.html", { waitUntil: "domcontentloaded" });
  await page.locator("#coach-question").fill("Explain how a monotonic stack solves next greater element.");
  await page.locator("#coach-consent").check();
  await page.locator("#coach-context-snapshot").check();
  await page.locator("#coach-submit").click();
  await expect(page.locator("#coach-status")).toContainText("Separately consent");
  expect(coachRequests).toBe(0);
});

test("AI DSA Coach sends separately consented private context and displays source references", async ({ page }) => {
  let submitted = null;
  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/coach") {
      submitted = route.request().postDataJSON();
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          answer: "Your saved total is 120 [S1].",
          model: "test-model",
          generatedAt: "2026-12-02T00:00:00.000Z",
          aiGenerated: true,
          sources: [{ reference: "S1", label: "Saved LeetCode profile snapshot", source: "LeetMetric private snapshot", asOf: "2026-12-01" }],
          contextNotices: [],
          disclaimer: "AI-generated."
        })
      });
    }
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Sign in." }) });
  });
  await page.goto("/coach.html", { waitUntil: "domcontentloaded" });
  await page.locator("#coach-question").fill("Explain how a monotonic stack solves next greater element.");
  await page.locator("#coach-consent").check();
  await page.locator("#coach-context-snapshot").check();
  await page.locator("#coach-context-consent").check();
  await page.locator("#coach-submit").click();
  await expect(page.locator("#coach-answer")).toContainText("Your saved total is 120");
  await expect(page.locator("#coach-answer")).toContainText("[S1] Saved LeetCode profile snapshot");
  expect(submitted.contextSelection).toEqual({ includeLatestSnapshot: true, includeRevisionNotes: false });
  expect(submitted.savedContextConsent).toBe(true);
  await expect(page.locator("#coach-context-consent")).not.toBeChecked();
});

test("developer profile renders source-attributed Codeforces contest history", async ({ page }) => {
  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/developer/codeforces/sample_handle") {
      return route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({
          platform: "Codeforces", username: "sample_handle",
          url: "https://codeforces.com/profile/sample_handle",
          rating: 1250, maxRating: 1300, rank: "specialist", maxRank: "specialist",
          contribution: 0, friendOfCount: 3, lastOnlineAt: 0, registrationAt: 1700000000
        })
      });
    }
    if (pathname === "/api/contests/codeforces/sample_handle") {
      return route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({
          platform: "Codeforces", username: "sample_handle",
          summary: { contests: 2, lastTenAverageChange: 15, totalRatingChange: 30, positiveContests: 2, negativeContests: 0 },
          history: [{ contestName: "Sample Round", date: "2026-11-30T00:00:00.000Z", change: 30, rank: 100, newRating: 1250 }]
        })
      });
    }
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Sign in." }) });
  });
  await page.goto("/developer-profile.html", { waitUntil: "domcontentloaded" });
  await page.locator("#dev-codeforces").fill("sample_handle");
  await page.locator("#dev-submit").click();
  await expect(page.locator("#developer-codeforces-history")).toContainText("Codeforces rated-contest history");
  await expect(page.locator("#developer-codeforces-history")).toContainText("Sample Round");
  await expect(page.locator("#developer-codeforces-history")).toContainText("Last 10 average change");
});

test("company preparation workspace exposes pack builder and problem entry", async ({ page }) => {
  await interceptPrivateApis(page);
  await page.goto("/company-prep.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#pack-form")).toBeVisible();
  await expect(page.locator("#add-problem")).toBeVisible();
  await expect(page.locator("#pack-library")).toBeVisible();
});

test("contest intelligence page exposes both public provider inputs", async ({ page }) => {
  await interceptPrivateApis(page);
  await page.goto("/contest-intelligence.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#contest-leetcode")).toBeVisible();
  await expect(page.locator("#contest-codeforces")).toBeVisible();
  await expect(page.locator("#contest-submit")).toBeVisible();
});

test("community page separates GitHub verification from public publication", async ({ page }) => {
  await interceptPrivateApis(page);
  await page.goto("/community.html", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#verification-start")).toBeVisible();
  await expect(page.locator("#publish-profile")).toBeVisible();
  await expect(page.locator("#publish-button")).toBeDisabled();
  await expect(page.locator("#leaderboard-list")).toBeVisible();
});

test("Chrome quick capture survives sign-in and prefills the private revision form", async ({ page }) => {
  let authenticated = false;
  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/auth/me") {
      return route.fulfill({
        status: authenticated ? 200 : 401,
        contentType: "application/json",
        body: JSON.stringify(authenticated
          ? { user: { id: "test-user", name: "Test User", email: "test@example.test", leetcodeUsername: "test_handle" } }
          : { error: "Sign in to continue." })
      });
    }
    if (pathname === "/api/auth/login") {
      authenticated = true;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "test-user" } }) });
    }
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Sign in to use this feature." }) });
  });

  await page.goto("/dashboard.html?extension=1&title=Two%20Sum&difficulty=Easy&problemUrl=https%3A%2F%2Fleetcode.com%2Fproblems%2Ftwo-sum%2F", {
    waitUntil: "domcontentloaded"
  });
  await expect(page).toHaveURL(/login\.html\?next=/);
  const loginUrl = new URL(page.url());
  const returnPath = loginUrl.searchParams.get("next");
  expect(returnPath).toContain("/dashboard.html?extension=1");
  expect(returnPath).toContain("title=Two%20Sum");
  await page.locator("#login-email").fill("test@example.test");
  await page.locator("#login-password").fill("test-password");
  await page.locator('form[data-auth="login"] button[type="submit"]').click();

  await expect(page).toHaveURL(/dashboard\.html\?extension=1/);
  await expect(page.locator("#revision-title")).toHaveValue("Two Sum");
  await expect(page.locator("#revision-difficulty")).toHaveValue("Easy");
  await expect(page.locator("#revision-url")).toHaveValue("https://leetcode.com/problems/two-sum/");
});

test("login rejects external post-auth redirect targets", async ({ page }) => {
  let authenticated = false;
  await page.route("**/api/**", async (route) => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname === "/api/auth/me") {
      return route.fulfill({
        status: authenticated ? 200 : 401,
        contentType: "application/json",
        body: JSON.stringify(authenticated
          ? { user: { id: "test-user", name: "Test User", email: "test@example.test", leetcodeUsername: "" } }
          : { error: "Sign in." })
      });
    }
    if (pathname === "/api/auth/login") {
      authenticated = true;
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "test-user" } }) });
    }
    return route.fulfill({ status: 401, contentType: "application/json", body: JSON.stringify({ error: "Sign in." }) });
  });
  await page.goto("/login.html?next=https%3A%2F%2Fevil.example%2Fsteal");
  await page.locator("#login-email").fill("test@example.test");
  await page.locator("#login-password").fill("test-password");
  await page.locator('form[data-auth="login"] button[type="submit"]').click();
  await expect(page).toHaveURL(/127\.0\.0\.1:4173\/dashboard\.html$/);
});
