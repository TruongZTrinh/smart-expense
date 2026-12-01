const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  const checks = [];
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:3100");
  for (const width of [1440, 360]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({
      path: `docs/screenshots/redesign-vault-${width}.png`,
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  for (const theme of ["light", "dark"]) {
    await page.goto("http://127.0.0.1:3100/#settings");
    await page.getByLabel("Appearance").selectOption(theme);
    for (const route of [
      "overview",
      "transactions",
      "capture",
      "reports",
      "accounts",
      "settings",
    ]) {
      await page.goto(`http://127.0.0.1:3100/#${route}`);
      for (const width of [1440, 360]) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(120);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        );
        const audit = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze();
        const violations = audit.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        }));
        checks.push({ theme, route, width, overflow, violations });
        fs.writeFileSync(
          "docs/design/accessibility-layout-results.json",
          JSON.stringify({ checks, errors }, null, 2),
        );
        await page.screenshot({
          path: `docs/screenshots/redesign-${route}-${theme}-${width}.png`,
          fullPage: true,
        });
      }
    }
  }
  await page.goto("http://127.0.0.1:3100/#overview");
  await page.setViewportSize({ width: 768, height: 1000 });
  await expect(
    page
      .getByRole("navigation", { name: "Main navigation" })
      .getByText("Transactions"),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/screenshots/redesign-tablet-final.png",
    fullPage: true,
  });
  await page.getByText("View daily spending data (VND)").click();
  await expect(page.getByRole("table")).toBeVisible();
  await page
    .getByRole("button", { name: "Add transaction", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Add transaction", exact: true }),
  ).toBeFocused();
  await page.goto("http://127.0.0.1:3100/#transactions");
  await page
    .getByRole("textbox", { name: "Search transactions" })
    .fill("no-such-synthetic-title");
  await expect(
    page.getByRole("heading", { name: "No matching transactions" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open Smart Capture" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 360, height: 900 });
  await page.screenshot({
    path: "docs/screenshots/redesign-empty-filter.png",
    fullPage: true,
  });
  await page.goto("http://127.0.0.1:3100/#settings");
  await page.getByLabel("Language").selectOption("vi");
  await page.screenshot({
    path: "docs/screenshots/redesign-vietnamese.png",
    fullPage: true,
  });
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  await page.getByLabel("Language").selectOption("en");
  await page
    .getByRole("button", { name: "Add transaction", exact: true })
    .click();
  await page
    .getByLabel("Title", { exact: true })
    .fill(
      "Long synthetic transaction title that wraps cleanly across a narrow phone screen",
    );
  await page.getByLabel("Amount (VND)").fill("123456789");
  await page.screenshot({
    path: "docs/screenshots/redesign-mobile-form.png",
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  fs.writeFileSync(
    "docs/design/accessibility-layout-results.json",
    JSON.stringify(
      {
        checks,
        errors,
        interactions: [
          "tablet labels",
          "chart table disclosure",
          "Escape and focus restoration",
          "empty filter recovery",
          "Vietnamese settings",
          "mobile transaction form",
          "reduced motion",
        ],
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      screens: checks.length,
      overflow: checks.filter((c) => c.overflow),
      violations: checks.filter((c) => c.violations.length),
      errors,
    }),
  );
  await browser.close();
  if (checks.some((c) => c.overflow || c.violations.length) || errors.length)
    process.exitCode = 1;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
