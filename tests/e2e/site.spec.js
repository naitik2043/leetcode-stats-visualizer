const { test, expect } = require("@playwright/test");

function sampleProfile(cacheState = "fresh") {
  return {
    username: "sample_user",
    fetchedAt: "2026-11-28T08:00:00.000Z",
    cache: {
      state: cacheState,
      stale: cacheState !== "fresh",
      ageSeconds: cacheState === "fresh" ? 30 : 1800
    },
    stats: {
      totalSolved: 20,
      solved: { easy: 10, medium: 8, hard: 2 },
      totalQuestions: { easy: 900, medium: 1900, hard: 800 },
      acceptedTotal: 25,
      submissionTotal: 40,
      acceptanceRate: 62.5
    },
    activity: { currentStreak: 2, totalActiveDays: 20, daily: [] },
    topics: [
      { name: "Dynamic Programming", slug: "dynamic-programming", solved: 1, level: "advanced" },
      { name: "Array", slug: "array", solved: 8, level: "fundamental" },
      { name: "Graph", slug: "graph", solved: 3, level: "intermediate" }
    ],
    contest: null
  };
}

test("homepage navigation and light/dark theme preference work", async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.setItem("leetmetric-theme", "dark"); } catch { /* Isolate the test from the machine theme. */ }
  });
  await page.goto("/");
  await expect(page).toHaveTitle(/LeetMetric/);
  await expect(page.getByRole("main")).toBeVisible();
  const navToggle = page.locator(".site-menu-toggle");
  await expect(navToggle).toBeVisible();
  await navToggle.click();
  await expect(page.locator("#site-navigation-panel")).toBeVisible();
  await expect(page.locator("#site-navigation-panel").getByRole("link", { name: "Performance intelligence" })).toBeVisible();
  await expect(page.locator("#site-navigation-panel").getByRole("link", { name: "Mock interview" })).toBeVisible();
  await navToggle.click();
  await expect(page.locator("#site-navigation-panel")).toBeHidden();

  const themeButton = page.locator("[data-theme-toggle]");
  await expect(themeButton).toHaveAttribute("aria-label", "Switch to light mode");
  await themeButton.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => localStorage.getItem("leetmetric-theme"))).toBe("light");

  await themeButton.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("code review lab analyzes a nested-loop example in the browser", async ({ page }) => {
  await page.goto("/code-lab.html");
  await page.locator("#code-source").fill(
    "for (int i = 0; i < n; i++) {\\n  for (int j = 0; j < n; j++) {\\n    work();\\n  }\\n}"
  );
  await page.locator("#code-analyze").click();

  await expect(page.locator("#code-review-results")).toBeVisible();
  await expect(page.locator("#code-time")).toHaveText("O(n^2) likely");
  await expect(page.locator("#code-review-status")).toContainText("No code was executed");
});

test("roadmap generation labels stale data and keeps a browser copy when account sync is unavailable", async ({ page }) => {
  await page.route("**/api/leetcode/sample_user", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(sampleProfile("stale-if-error"))
  }));
  await page.route("**/api/roadmaps**", (route) => route.fulfill({
    status: 401,
    contentType: "application/json",
    body: JSON.stringify({ error: "Sign in to synchronize roadmaps across devices." })
  }));

  await page.goto("/roadmap.html");
  await page.locator("#roadmap-username").fill("sample_user");
  await page.locator("#roadmap-horizon").selectOption("7");
  await page.locator("#roadmap-submit").click();

  await expect(page.locator("#roadmap-results")).toBeVisible();
  await expect(page.locator("#roadmap-title")).toHaveText("sample_user · 7-day roadmap");
  await expect(page.locator("#roadmap-status")).toContainText("cached public snapshot");
  await expect(page.locator("#roadmap-status")).toHaveClass(/warning/);
  await expect(page.locator("#roadmap-weeks h3").first()).toHaveText("Dynamic Programming");

  await page.locator("#roadmap-save").click();
  await expect(page.locator("#roadmap-status")).toContainText("A browser copy was saved");
  const localCopy = await page.evaluate(() => localStorage.getItem("leetmetric-roadmap:sample_user:7"));
  expect(localCopy).not.toBeNull();
});


test("password reset tokens are read from the URL fragment and removed from browser history", async ({ page }) => {
  const token = "a".repeat(64);
  for (const suffix of ["#token=" + token, "?token=" + token]) {
    await page.goto("/reset-password.html" + suffix);
    await expect(page.locator("#reset-token")).toHaveValue(token);
    await expect.poll(() => new URL(page.url()).hash).toBe("");
    expect(new URL(page.url()).searchParams.has("token")).toBe(false);
    expect(page.url()).not.toContain(token);
  }
});


test("shared footer exposes grouped navigation, legal links and accessible back-to-top control", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator(".site-footer");
  await expect(footer).toBeVisible();
  await expect(footer.getByRole("navigation", { name: "Product links" })).toBeVisible();
  await expect(footer.getByRole("navigation", { name: "Explore links" })).toBeVisible();
  await expect(footer.getByRole("link", { name: /Privacy/ })).toHaveAttribute("href", "/privacy.html");
  await expect(footer.getByRole("link", { name: /Back to top/ })).toHaveAttribute("href", "#top");
  await expect(footer.getByRole("link", { name: /GitHub repository/ })).toHaveAttribute("target", "_blank");
});

test("mobile navigation opens and closes with Escape and link selection", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const button = page.locator(".site-menu-toggle");
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".site-header")).toHaveClass(/site-menu-open/);
  await page.keyboard.press("Escape");
  await expect(page.locator(".site-header")).not.toHaveClass(/site-menu-open/);
  await button.click();
  await page.locator("#site-navigation-panel a[href='/features.html']").click();
  await expect(page).toHaveURL(/features\.html$/);
  await expect(page.locator(".site-header")).not.toHaveClass(/site-menu-open/);
});


test("homepage product discovery cards remain usable across desktop and mobile widths", async ({ page }) => {
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "More than a stats page." })).toBeVisible();
    await expect(page.locator(".toolkit-card")).toHaveCount(4);
    await expect(page.locator(".toolkit-privacy")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow, `Unexpected horizontal overflow at ${width}px`).toBe(false);
  }
});


test("tablet navigation uses the compact menu instead of squeezing desktop links", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/");
  const button = page.locator(".site-menu-toggle");
  await expect(button).toBeVisible();
  await button.click();
  await expect(page.locator(".site-header")).toHaveClass(/site-menu-open/);
  await expect(page.locator("#site-navigation-panel")).toBeVisible();
  await expect(page.locator("#site-navigation-panel .site-menu-group")).toHaveCount(4);
  await expect(page.locator("#site-navigation-panel").getByRole("link", { name: "Code Vault" })).toBeVisible();
});

test("authenticated users get an accessible profile menu with settings and sign out", async ({ page }) => {
  const user = { id: "account-menu-user", name: "Sample Developer", email: "developer@example.test", leetcodeUsername: "sample_user" };
  let logoutCalls = 0;
  await page.route("**/api/auth/me", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user }) }));
  await page.route("**/api/auth/logout", (route) => {
    logoutCalls += 1;
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });
  await page.goto("/");
  const profileButton = page.getByRole("button", { name: "Open account menu for Sample Developer" });
  await expect(profileButton).toBeVisible();
  await expect(profileButton.locator(".account-avatar")).toHaveText("SD");
  await profileButton.click();
  const panel = page.locator("#account-menu-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".account-identity-name")).toHaveText(user.name);
  await expect(panel.locator(".account-identity-email")).toHaveText(user.email);
  await expect(panel.getByRole("link", { name: /Profile & preferences/ })).toHaveAttribute("href", "/dashboard.html#profile-settings");
  await expect(panel.getByRole("link", { name: /Account & privacy/ })).toHaveAttribute("href", "/dashboard.html#account-settings");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(profileButton).toHaveAttribute("aria-expanded", "false");
  await profileButton.click();
  await panel.getByRole("button", { name: /Sign out/ }).click();
  await expect.poll(() => logoutCalls).toBe(1);
  await expect(page).toHaveURL("/");
});

test("public navigation keeps sign-in actions when no account session exists", async ({ page }) => {
  await page.route("**/api/auth/me", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: null }) }));
  await page.goto("/");
  await expect(page.locator("#header-actions").getByRole("link", { name: "Log in" })).toBeVisible();
  await expect(page.locator("#header-actions").getByRole("link", { name: "Create account" })).toBeVisible();
  await expect(page.locator(".account-menu-trigger")).toHaveCount(0);
});

test("feature navigation closes when clicking outside", async ({ page }) => {
  await page.goto("/");
  const toggle = page.locator(".site-menu-toggle");
  await toggle.click();
  await expect(page.locator("#site-navigation-panel")).toBeVisible();
  await page.locator("main").click({ position: { x: 8, y: 8 } });
  await expect(page.locator("#site-navigation-panel")).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});