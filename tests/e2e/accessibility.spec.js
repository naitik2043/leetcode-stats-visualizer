const { test, expect } = require("@playwright/test");

async function mockOperationsRequests(page) {
  await page.route("**/api/health", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ status: "ok", checks: { database: "ok" }, durationMs: 20 }) }));
  await page.route("https://raw.githubusercontent.com/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ schemaVersion: 1, records: [] }) }));
  await page.route("https://api.github.com/repos/**/issues**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
}

const PUBLIC_PAGES = ["/", "/features.html", "/roadmap.html", "/code-lab.html", "/mock-interview.html", "/operations.html"];
const VIEWPORT_WIDTHS = [360, 390, 768, 1024, 1440];

test("core public pages have no WCAG 2.1 A/AA axe violations", async ({ page }) => {
  await mockOperationsRequests(page);
  for (const route of PUBLIC_PAGES) {
    await page.goto(route);
    await page.addScriptTag({ path: require.resolve("axe-core") });
    const violations = await page.evaluate(async () => {
      const result = await window.axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }
      });
      return result.violations.map((item) => ({
        id: item.id,
        impact: item.impact,
        description: item.description,
        targets: item.nodes.map((node) => ({ selectors: node.target, failureSummary: node.failureSummary, checks: node.any.map((check) => check.data) }))
      }));
    });
    expect(violations, route + " accessibility violations").toEqual([]);
  }
});

test("public pages do not overflow the viewport at common phone, tablet and desktop widths", async ({ page }) => {
  await mockOperationsRequests(page);
  for (const route of PUBLIC_PAGES) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    for (const width of VIEWPORT_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => {
        const viewport = document.documentElement.clientWidth;
        const offenders = [...document.body.querySelectorAll("*")]
          .map((element) => {
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return {
              selector: element.tagName.toLowerCase() +
                (element.id ? "#" + element.id : "") +
                (typeof element.className === "string" && element.className.trim()
                  ? "." + element.className.trim().split(/\\s+/).slice(0, 3).join(".")
                  : ""),
              left: Math.round(rect.left),
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              scrollWidth: element.scrollWidth,
              clientWidth: element.clientWidth,
              overflowX: style.overflowX,
              position: style.position
            };
          })
          .filter((item) => item.right > viewport + 1 || item.left < -1 || (item.scrollWidth > item.clientWidth + 1 && !["auto", "scroll"].includes(item.overflowX)))
          .slice(0, 20);
        return {
          viewport,
          document: document.documentElement.scrollWidth,
          offenders
        };
      });
      expect(
        dimensions.document,
        route + " overflows at " + width + "px: " + JSON.stringify(dimensions.offenders)
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  }
});
