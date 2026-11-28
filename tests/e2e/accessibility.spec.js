const { test, expect } = require("@playwright/test");

const PUBLIC_PAGES = ["/", "/features.html", "/roadmap.html", "/code-lab.html"];
const VIEWPORT_WIDTHS = [360, 390, 768, 1024, 1440];

test("core public pages have no WCAG 2.1 A/AA axe violations", async ({ page }) => {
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
        targets: item.nodes.map((node) => node.target)
      }));
    });
    expect(violations, route + " accessibility violations").toEqual([]);
  }
});

test("public pages do not overflow the viewport at common phone, tablet and desktop widths", async ({ page }) => {
  for (const route of PUBLIC_PAGES) {
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    for (const width of VIEWPORT_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        document: document.documentElement.scrollWidth
      }));
      expect(
        dimensions.document,
        route + " overflows at " + width + "px"
      ).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  }
});
