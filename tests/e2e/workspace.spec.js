const { test, expect } = require("@playwright/test");

function sampleProfile() {
  return {
    username: "sample_user",
    fetchedAt: "2026-11-29T00:00:00.000Z",
    cache: { state: "fresh", stale: false, ageSeconds: 20 },
    stats: {
      totalSolved: 20,
      solved: { easy: 10, medium: 8, hard: 2 },
      totalQuestions: { easy: 900, medium: 1900, hard: 800 },
      acceptedTotal: 25,
      submissionTotal: 40,
      acceptanceRate: 62.5
    },
    activity: { currentStreak: 2, totalActiveDays: 20, daily: [] },
    topics: [{ name: "Arrays", slug: "array", solved: 8, level: "fundamental" }],
    contest: null
  };
}

test("authenticated dashboard supports JSON, CSV and paged Code Vault exports", async ({ page }) => {
  const user = {
    id: "test-user-123", name: "Sample Developer", email: "developer@example.test",
    leetcodeUsername: "sample_user", createdAt: "2026-01-01T00:00:00.000Z"
  };
  let chunkRequests = 0;

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;

    if (path === "/api/auth/me" || path === "/api/user/profile") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user }) });
    }
    if (path === "/api/leetcode/sample_user") {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(sampleProfile()) });
    }
    if (path === "/api/user/export" && url.searchParams.get("format") === "csv") {
      return route.fulfill({
        status: 200,
        contentType: "text/csv; charset=utf-8",
        body: "record_type,id,username\r\naccount,user-123,sample_user\r\n"
      });
    }
    if (path === "/api/user/export" && url.searchParams.get("section") === "codeVault") {
      chunkRequests += 1;
      const first = chunkRequests === 1;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          schemaVersion: 1,
          product: "LeetMetric",
          section: "codeVault",
          exportedAt: "2026-11-29T00:00:00.000Z",
          items: [{
            id: first ? "507f1f77bcf86cd799439011" : "507f1f77bcf86cd799439012",
            title: "Test snippet",
            content: "safe test content"
          }],
          pagination: {
            limit: 10,
            hasMore: first,
            nextCursor: first ? "507f1f77bcf86cd799439011" : null
          }
        })
      });
    }
    if (path === "/api/user/export") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ schemaVersion: 1, product: "LeetMetric", data: { profileSnapshots: [] } })
      });
    }
    if (path === "/api/analytics/snapshots") {
      return route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ username: "sample_user", snapshots: [], retentionDays: 180 })
      });
    }
    if (path === "/api/goals") {
      return route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ username: "sample_user", hasSnapshot: false, goals: [] })
      });
    }
    if (path === "/api/revisions") {
      return route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ username: "sample_user", revisions: [], limit: 100 })
      });
    }
    if (path === "/api/roadmaps") {
      return route.fulfill({
        status: 200, contentType: "application/json",
        body: JSON.stringify({ username: "sample_user", roadmaps: [], limit: 20 })
      });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  });

  await page.goto("/dashboard.html");
  await expect(page.locator("#welcome-name")).toHaveText(`Welcome, ${user.name}.`);
  await expect(page.locator("#welcome-email")).toHaveText(user.email);
  await expect(page.locator("#saved-username")).toHaveValue("sample_user");

  const [jsonDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-account-data").click()
  ]);
  expect(jsonDownload.suggestedFilename()).toMatch(/leetmetric-account-export-.*\.json/);
  await expect(page.locator("#export-account-status")).toContainText("JSON export downloaded");

  const [csvDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-workspace-csv").click()
  ]);
  expect(csvDownload.suggestedFilename()).toMatch(/leetmetric-workspace-export-.*\.csv/);
  await expect(page.locator("#export-workspace-csv-status")).toContainText("CSV downloaded");

  const [firstChunk] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-code-vault-chunk").click()
  ]);
  expect(firstChunk.suggestedFilename()).toBe("leetmetric-code-vault-part-001.json");
  await expect(page.locator("#export-code-vault-status")).toContainText("Download next Code Vault chunk");

  const [secondChunk] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#export-code-vault-chunk").click()
  ]);
  expect(secondChunk.suggestedFilename()).toBe("leetmetric-code-vault-part-002.json");
  await expect(page.locator("#export-code-vault-status")).toContainText("export is complete");
  expect(chunkRequests).toBe(2);
});

test("roadmap cloud-sync conflict is surfaced without silently overwriting progress", async ({ page }) => {
  let saved = null;
  await page.route("**/api/leetcode/sample_user", (route) => route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify(sampleProfile())
  }));
  await page.route("**/api/roadmaps**", async (route) => {
    const request = route.request();
    if (request.method() === "POST") {
      const input = request.postDataJSON();
      saved = {
        id: "roadmap-123",
        username: input.username,
        title: "Saved practice plan",
        horizonDays: input.horizonDays,
        plan: input.plan,
        progress: input.progress,
        version: 1,
        updatedAt: "2026-11-29T00:00:00.000Z"
      };
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ roadmap: saved })
      });
    }
    if (request.method() === "PATCH") {
      saved = { ...saved, version: 2 };
      return route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({
          code: "ROADMAP_VERSION_CONFLICT",
          error: "This roadmap changed in another session. Reload the saved version before editing it.",
          roadmap: saved
        })
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ roadmaps: saved ? [saved] : [] })
    });
  });

  await page.goto("/roadmap.html");
  await page.locator("#roadmap-username").fill("sample_user");
  await page.locator("#roadmap-horizon").selectOption("7");
  await page.locator("#roadmap-submit").click();
  await expect(page.locator("#roadmap-results")).toBeVisible();

  await page.locator("#roadmap-save").click();
  await expect(page.locator("#roadmap-status")).toContainText("saved to your LeetMetric account");
  await expect(page.locator("#roadmap-saved-plans option[value='roadmap-123']")).toHaveCount(1);
  await page.locator("#roadmap-saved-plans").selectOption("roadmap-123");
  await page.locator("#roadmap-load-saved").click();
  await page.locator('[data-week-check="1"]').check();
  await page.locator("#roadmap-save").click();

  await expect(page.locator("#roadmap-status")).toContainText("changed in another session");
  await expect(page.locator("#roadmap-saved-plans")).toHaveValue("roadmap-123");
});


test("authenticated dashboard remains usable without horizontal overflow on mobile, tablet and desktop", async ({ page }) => {
  const user = {
    id: "responsive-user",
    name: "Responsive Test",
    email: "responsive@example.test",
    leetcodeUsername: "sample_user",
    createdAt: "2026-01-01T00:00:00.000Z"
  };

  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path === "/api/auth/me" || path === "/api/user/profile") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ user })
      });
    }
    if (path === "/api/leetcode/sample_user") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(sampleProfile())
      });
    }
    if (path === "/api/analytics/snapshots") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ username: "sample_user", snapshots: [], retentionDays: 180 })
      });
    }
    if (path === "/api/goals") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ username: "sample_user", hasSnapshot: false, goals: [] })
      });
    }
    if (path === "/api/revisions") {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ username: "sample_user", revisions: [], limit: 100 })
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true })
    });
  });

  await page.goto("/dashboard.html");
  await expect(page.locator("#welcome-email")).toHaveText(user.email);

  for (const width of [360, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      document: document.documentElement.scrollWidth
    }));
    expect(
      layout.document,
      "Authenticated dashboard overflows at " + width + "px"
    ).toBeLessThanOrEqual(layout.viewport + 1);
  }
});
