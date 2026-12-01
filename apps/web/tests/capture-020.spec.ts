import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFileSync } from "node:fs";
import { demoLedger, seal } from "@expense/core";

test("V1 backup metadata survives editing without truncation", async ({
  page,
}) => {
  const ledger = demoLedger();
  const provider = "Synthetic long provider ".repeat(8);
  const reference = "LEGACY-REFERENCE-".repeat(8);
  ledger.transactions = [
    {
      ...ledger.transactions[0],
      title: "Legacy metadata synthetic",
      provider,
      reference,
    },
  ];
  const envelope = await seal(ledger, "synthetic backup passphrase", (count) =>
    crypto.getRandomValues(new Uint8Array(count)),
  );
  await page.goto("/");
  await page
    .getByLabel("Passphrase", { exact: true })
    .fill("synthetic metadata passphrase");
  await page
    .getByLabel("Confirm passphrase")
    .fill("synthetic metadata passphrase");
  await page.getByRole("button", { name: "Create private vault" }).click();
  await page.goto("/#settings");
  await page
    .getByRole("button", { name: "Restore backup", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Backup passphrase")
    .fill("synthetic backup passphrase");
  await dialog
    .getByLabel("Backup file")
    .setInputFiles({
      name: "synthetic-v1.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(envelope)),
    });
  page.once("dialog", (d) => d.accept());
  await dialog
    .getByRole("button", { name: "Restore backup", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await page.goto("/#transactions");
  await page.getByRole("button", { name: /Legacy metadata synthetic/ }).click();
  await dialog
    .getByLabel("Title", { exact: true })
    .fill("Legacy metadata edited");
  await dialog
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole("button", { name: /Legacy metadata edited/ }).click();
  await dialog.getByText("Bank and reference", { exact: true }).click();
  await expect(dialog.getByLabel("Bank or provider")).toHaveValue(provider);
  await expect(dialog.getByLabel("Transaction reference")).toHaveValue(
    reference,
  );
});

test("bank review corrects provider/reference and checks duplicate before confirmation", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  await page.goto("/#capture");
  await page.getByRole("button", { name: "Bank text", exact: true }).click();
  const text =
    "Techcombank\nGiao dịch thành công\nAmount: 125,000 VND\nThời gian thực hiện: 01/12/2026 10:15\nChuyển đến: NGUYEN DEMO\nReference: SYNTH020\nDescription: Synthetic review";
  await page.getByLabel("Paste a transaction message").fill(text);
  await page
    .getByRole("button", { name: "Create drafts", exact: true })
    .click();
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Amount (VND)")).toHaveValue("125000");
  await expect(dialog.getByLabel("Bank or provider")).toHaveValue(
    "Techcombank",
  );
  await dialog.getByRole("button", { name: "Use recipient as title" }).click();
  await expect(dialog.getByLabel("Title", { exact: true })).toHaveValue(
    "NGUYEN DEMO",
  );
  await dialog.getByText("Bank and reference", { exact: true }).click();
  await dialog.getByLabel("Bank or provider").fill("MB Bank");
  await dialog.getByLabel("Transaction reference").fill("SYNTH020CORRECTED");
  await dialog
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  await page
    .getByLabel("Paste a transaction message")
    .fill(
      text
        .replace("Techcombank", "MB Bank")
        .replace("SYNTH020", "SYNTH020CORRECTED"),
    );
  await page
    .getByRole("button", { name: "Create drafts", exact: true })
    .click();
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
  await dialog
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(dialog.getByText(/Possible duplicate:/)).toBeVisible();
  await expect(
    dialog.getByRole("checkbox", { name: /I checked/ }),
  ).not.toBeChecked();
  await dialog.getByRole("checkbox", { name: /I checked/ }).check();
  await dialog
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
});

test("bounded OCR batches can be cancelled before recognition without saving", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  await page.goto("/#capture");
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jS1cAAAAASUVORK5CYII=",
    "base64",
  );
  await page.locator("input[type=file]").setInputFiles(
    Array.from({ length: 11 }, (_, i) => ({
      name: `synthetic-${i}.png`,
      mimeType: "image/png",
      buffer: png,
    })),
  );
  await expect(page.locator(".field-error[role=alert]")).toContainText(
    "Choose up to 10",
  );
  await page.locator("input[type=file]").setInputFiles({
    name: "synthetic.png",
    mimeType: "image/png",
    buffer: png,
  });
  await page
    .getByRole("button", { name: "Cancel recognition", exact: true })
    .click();
  await expect(page.locator(".field-error[role=alert]")).toContainText(
    "Recognition cancelled",
  );
  await expect(
    page.getByRole("button", { name: "Choose screenshots", exact: true }),
  ).toBeEnabled();
  await expect(
    page.getByRole("button", { name: "Review draft", exact: true }),
  ).toHaveCount(0);
});

test("capture review renders at phone tablet desktop sizes in both themes", async ({
  page,
}) => {
  test.setTimeout(120000);
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  const reports = [];
  for (const theme of ["light", "dark"]) {
    await page.goto("/#settings");
    await page.getByLabel("Appearance").selectOption(theme);
    await page.goto("/#capture");
    await page.getByRole("button", { name: "Bank text", exact: true }).click();
    await page
      .getByLabel("Paste a transaction message")
      .fill(
        "Vietcombank\nGiao dịch thành công\nSố tiền: 125.000 VND\nNgười nhận: NGUYEN DEMO\nSố tham chiếu: SYNTH020\nNgày thực hiện: 01/12/2026 10:15",
      );
    await page
      .getByRole("button", { name: "Create drafts", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Review draft", exact: true })
      .click();
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      reports.push({ theme, width, violations: report.violations });
      await page.screenshot({
        path: `../../docs/screenshots/capture-020-${theme}-${width}.png`,
      });
    }
    await page
      .getByRole("button", { name: "Close dialog", exact: true })
      .click();
  }
  writeFileSync(
    "../../docs/design/capture-020-accessibility.json",
    JSON.stringify(reports, null, 2),
  );
  expect(reports.flatMap((r) => r.violations)).toEqual([]);
});
