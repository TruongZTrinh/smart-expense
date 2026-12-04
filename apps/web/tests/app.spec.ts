import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import { LedgerSchema, unseal } from "@expense/core";
test("demo CRUD, transfer, capture review, budgets, and theme work", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  await expect(
    page.getByRole("heading", { name: "Your money, a little clearer." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add transaction", exact: true })
    .click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Amount (VND)").fill("42000");
  await dialog.getByLabel("Title", { exact: true }).fill("Test lunch");
  await dialog.getByRole("button", { name: "Save transaction" }).click();
  await expect(dialog).not.toBeVisible();
  await page.goto("/#transactions");
  await page
    .getByRole("textbox", { name: "Search transactions" })
    .fill("Test lunch");
  await page.getByRole("button", { name: /Test lunch/ }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Amount (VND)").fill("43000");
  await dialog.getByRole("button", { name: "Save transaction" }).click();
  await expect(
    page.getByText("₫43,000", { exact: false }).first(),
  ).toBeVisible();
  await page.goto("/#capture");
  await page.getByRole("button", { name: "Quick text", exact: true }).click();
  await page
    .getByLabel("What did you spend?")
    .fill("Ăn sáng 35k, cà phê 25k, đổ xăng 50k");
  await page.getByRole("button", { name: "Create drafts" }).click();
  await expect(
    page.getByRole("heading", { name: "3 drafts to review" }),
  ).toBeVisible();
  await page.goto("/#reports");
  await page.getByRole("button", { name: "Set budget" }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Limit (VND)").fill("9000000");
  await dialog.getByRole("button", { name: "Save budget" }).click();
  await expect(dialog).not.toBeVisible();
  await page.goto("/#settings");
  await page.getByLabel("Appearance").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Language").selectOption("vi");
  await expect(page.getByRole("heading", { name: "Cài đặt" })).toBeVisible();
});
test("encrypted vault survives reload, rejects wrong passphrase, restores backup", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Passphrase", { exact: true })
    .fill("local test passphrase");
  await page.getByLabel("Confirm passphrase").fill("local test passphrase");
  await page.getByRole("button", { name: "Create private vault" }).click();
  await expect(
    page.getByRole("heading", { name: "Your money, a little clearer." }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Add transaction", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Amount (VND)").fill("123456");
  await dialog.getByLabel("Title", { exact: true }).fill("Private record");
  await dialog.getByRole("button", { name: "Save transaction" }).click();
  await expect(dialog).not.toBeVisible();
  const stored = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open("SmartExpense");
      r.onsuccess = () => resolve(r.result);
      r.onerror = reject;
    });
    const row = await new Promise<unknown>((resolve, reject) => {
      const r = db.transaction("vault").objectStore("vault").get("primary");
      r.onsuccess = () => resolve(r.result);
      r.onerror = reject;
    });
    db.close();
    return JSON.stringify(row);
  });
  expect(stored).not.toContain("Private record");
  await page.reload();
  await page
    .getByLabel("Passphrase", { exact: true })
    .fill("wrong passphrase here");
  await page.getByRole("button", { name: "Unlock vault" }).click();
  await expect(
    page.getByText("Unable to unlock. Check your passphrase."),
  ).toBeVisible();
  await page
    .getByLabel("Passphrase", { exact: true })
    .fill("local test passphrase");
  await page.getByRole("button", { name: "Unlock vault" }).click();
  await expect(page.getByText("Private record", { exact: true })).toBeVisible();
  await page.goto("/#settings");
  await page
    .getByRole("button", { name: "Encrypted backup", exact: true })
    .click();
  const backupDialog = page.getByRole("dialog");
  await backupDialog
    .getByLabel("Passphrase (at least 10 characters)")
    .fill("portable backup passphrase");
  const download = page.waitForEvent("download");
  await backupDialog.getByRole("button", { name: "Download backup" }).click();
  const file = await download;
  const path = await file.path();
  const contents = await readFile(path!, "utf8");
  expect(contents).not.toContain("Private record");
  const restored = LedgerSchema.parse(
    await unseal(JSON.parse(contents), "portable backup passphrase"),
  );
  expect(restored.transactions[0].title).toBe("Private record");
  await expect(backupDialog).not.toBeVisible();
  await page
    .getByRole("button", { name: "Restore backup", exact: true })
    .click();
  const restoreDialog = page.getByRole("dialog");
  await restoreDialog
    .getByLabel("Backup passphrase")
    .fill("portable backup passphrase");
  await restoreDialog.getByLabel("Backup file").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(contents),
  });
  page.once("dialog", (d) => d.accept());
  await restoreDialog
    .getByRole("button", { name: "Restore backup", exact: true })
    .click();
  await expect(restoreDialog).not.toBeVisible();
  const other = await page.context().newPage();
  await other.goto("/");
  await other
    .getByLabel("Passphrase", { exact: true })
    .fill("local test passphrase");
  await other.getByRole("button", { name: "Unlock vault" }).click();
  await expect(
    other.getByText(
      "This vault is already open in another tab. Lock that tab first.",
    ),
  ).toBeVisible();
  await other.close();
  await page.getByRole("button", { name: "Lock vault", exact: true }).click();
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  await page.goto("/#settings");
  await page
    .getByRole("button", { name: "Create a vault", exact: true })
    .click();
  const createDialog = page.getByRole("dialog");
  await createDialog
    .getByLabel("Passphrase (at least 10 characters)")
    .fill("a different passphrase");
  await createDialog
    .getByLabel("Confirm passphrase")
    .fill("a different passphrase");
  await createDialog
    .getByRole("button", { name: "Create vault", exact: true })
    .click();
  await expect(createDialog.getByText(/A vault already exists/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Exit demo", exact: true }).click();
  await page
    .getByLabel("Passphrase", { exact: true })
    .fill("local test passphrase");
  await page.getByRole("button", { name: "Unlock vault" }).click();
  await page.goto("/#overview");
  await expect(page.getByText("Private record", { exact: true })).toBeVisible();
});
test("account transfer updates both balances and leaves income and expenses unchanged", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  const before = await page.locator(".metric-panel>strong").allTextContents();
  await page.goto("/#accounts");
  const balancesBefore = await page
    .locator(".account-balance")
    .allTextContents();
  await page
    .getByRole("button", { name: "Make a transfer", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByRole("combobox", { name: "Type", exact: true }),
  ).toHaveValue("transfer");
  await dialog.getByLabel("Amount (VND)").fill("100000");
  await dialog
    .getByRole("combobox", { name: "Account", exact: true })
    .selectOption("mb");
  await dialog
    .getByRole("combobox", { name: "Destination", exact: true })
    .selectOption("cash");
  await dialog
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  const after = await page.locator(".account-balance").allTextContents();
  const value = (s: string) => Number(s.replace(/[^0-9-]/g, ""));
  expect(value(after[0])).toBe(value(balancesBefore[0]) - 100000);
  expect(value(after[1])).toBe(value(balancesBefore[1]) + 100000);
  await page.goto("/#overview");
  expect(await page.locator(".metric-panel>strong").allTextContents()).toEqual(
    before,
  );
});
test("local screenshot OCR and offline app shell work without remote requests", async ({
  page,
  context,
}) => {
  test.setTimeout(120000);
  const external: string[] = [];
  page.on("request", (r) => {
    if (
      r.url().startsWith("http") &&
      !r.url().startsWith("http://127.0.0.1:3100")
    )
      external.push(r.url());
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  await page.goto("/#capture");
  const data = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 850;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 1200, 850);
    ctx.fillStyle = "black";
    ctx.font = "38px Arial";
    [
      "MB Bank",
      "Transaction successful",
      "Amount: 125,000 VND",
      "Transaction date: 30/11/2026 09:30:45",
      "Reference: FT123456789",
      "Description: Coffee",
    ].forEach((text, i) => ctx.fillText(text, 65, 100 + i * 100));
    return c.toDataURL().split(",")[1];
  });
  await page.locator("input[type=file]").setInputFiles({
    name: "synthetic-bank.png",
    mimeType: "image/png",
    buffer: Buffer.from(data, "base64"),
  });
  await expect(
    page.getByRole("heading", { name: "1 drafts to review" }),
  ).toBeVisible({ timeout: 90000 });
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
  await expect(page.getByRole("dialog").getByLabel("Amount (VND)")).toHaveValue(
    "125000",
  );
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close dialog" })
    .click();
  expect(external).toEqual([]);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Explore demo workspace" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  await page.goto("/#overview");
  await expect(
    page.getByRole("heading", { name: "Your money, a little clearer." }),
  ).toBeVisible();
  await context.setOffline(false);
});
test("keyboard dialogs and automated accessibility checks in both themes", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  for (const theme of ["light", "dark"]) {
    if (theme === "dark")
      await page.getByRole("button", { name: "Toggle color theme" }).click();
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      report.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
    await page.screenshot({
      path: `test-results/overview-${theme}.png`,
      fullPage: true,
    });
  }
  await page
    .getByRole("button", { name: "Add transaction", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Add transaction", exact: true }),
  ).toBeFocused();
});
for (const width of [360, 768, 1440])
  test(`responsive layout at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.getByRole("button", { name: "Explore demo workspace" }).click();
    await expect(
      page.getByRole("heading", { name: "Your money, a little clearer." }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
    await page.screenshot({
      path: `test-results/overview-${width}.png`,
      fullPage: true,
    });
    await page.goto("/#capture");
    await expect(
      page.getByRole("heading", {
        name: "One document. One reviewed transaction.",
      }),
    ).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
  });
