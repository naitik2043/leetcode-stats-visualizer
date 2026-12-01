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

test("Chrome quick capture parameters prefill the private revision form safely", async ({ page }) => {
  await interceptPrivateApis(page);
  await page.goto("/dashboard.html?extension=1&title=Two%20Sum&difficulty=Easy&problemUrl=https%3A%2F%2Fleetcode.com%2Fproblems%2Ftwo-sum%2F", {
    waitUntil: "domcontentloaded"
  });
  await expect(page.locator("#revision-title")).toHaveValue("Two Sum");
  await expect(page.locator("#revision-difficulty")).toHaveValue("Easy");
  await expect(page.locator("#revision-url")).toHaveValue("https://leetcode.com/problems/two-sum/");
});
