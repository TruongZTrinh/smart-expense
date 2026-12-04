import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFileSync, mkdirSync, readFileSync } from "node:fs";
import { LedgerSchema, unseal } from "@expense/core";
const receipt =
  "Restaurant Receipt\nMerchant: Synthetic Cafe\nDate: 03/12/2026 10:30\nCoffee 2 x 25,000 = 50,000\nCake | 1 | 30000 | 30000\nSubtotal: 80,000 VND\nVAT: 8,000 VND\nDiscount: 5,000 VND\nTotal: 83,000 VND\nInvoice no: SYNTH030";
function pdf(lines: string[]) {
  const content =
    "BT /F1 16 Tf 30 790 Td " +
    lines
      .map(
        (l, i) => (i ? "0 -26 Td " : "") + `(${l.replace(/[()\\]/g, " ")}) Tj`,
      )
      .join("\n") +
    " ET";
  return pdfObjects([
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    Buffer.from(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    ),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"),
    Buffer.from(
      `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    ),
  ]);
}
function pdfObjects(objects: Buffer[]) {
  const chunks = [Buffer.from("%PDF-1.4\n")],
    offsets = [0];
  let length = chunks[0].length;
  for (const [i, obj] of objects.entries()) {
    offsets.push(length);
    const chunk = Buffer.concat([
      Buffer.from(`${i + 1} 0 obj\n`),
      obj,
      Buffer.from("\nendobj\n"),
    ]);
    chunks.push(chunk);
    length += chunk.length;
  }
  chunks.push(
    Buffer.from(
      `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
        .slice(1)
        .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
        .join(
          "",
        )}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF`,
    ),
  );
  return Buffer.concat(chunks);
}
async function start(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Explore demo workspace" }).click();
  await page.goto("/#capture");
}
async function textDraft(
  page: import("@playwright/test").Page,
  text = receipt,
) {
  await page
    .getByRole("button", { name: "Document text", exact: true })
    .click();
  await page.getByLabel("Paste document text").fill(text);
  await page
    .getByRole("button", { name: "Create drafts", exact: true })
    .click();
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
}
test("document review corrections, item validation and cross-document duplicate warning", async ({
  page,
}) => {
  await start(page);
  await textDraft(page);
  const d = page.getByRole("dialog");
  await expect(d.getByLabel("Document type")).toHaveValue("receipt");
  await expect(d.getByLabel("Amount (VND)", { exact: true })).toHaveValue(
    "83000",
  );
  await expect(d.getByLabel("Line items")).toContainText("");
  await d.getByLabel("Line items").fill("Coffee | 2 | 25000 | -50000");
  await d
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(d).toBeVisible();
  await expect(d.locator("[role=alert]").last()).toBeVisible();
  await d
    .getByLabel("Line items")
    .fill("Coffee | 2 | 25000 | 50000\nCake | 1 | 30000 | 30000");
  await d.getByLabel("Merchant", { exact: true }).fill("Corrected Cafe");
  await d
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(d).not.toBeVisible();
  await textDraft(page);
  await d
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(d.getByText(/Possible duplicate:/)).toBeVisible();
  await expect(d).toBeVisible();
  await d.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.goto("/#transactions");
  await page.getByRole("button", { name: /Synthetic Cafe/ }).click();
  await expect(d.getByLabel("Merchant", { exact: true })).toHaveValue(
    "Corrected Cafe",
  );
  await expect(d.getByLabel("Tax (VND)", { exact: true })).toHaveValue("8000");
  await expect(d.getByLabel("Line items")).toHaveValue(/Cake/);
});
test("local text PDF imports without external network and survives offline processing", async ({
  page,
  context,
}) => {
  test.setTimeout(150000);
  const external: string[] = [];
  page.on("request", (r) => {
    if (
      /^https?:/.test(r.url()) &&
      !r.url().startsWith("http://127.0.0.1:3100")
    )
      external.push(r.url());
  });
  await start(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.locator("input[type=file]").setInputFiles({
    name: "synthetic-invoice.pdf",
    mimeType: "application/pdf",
    buffer: pdf(receipt.split("\n")),
  });
  await expect(
    page.getByRole("button", { name: "Review draft", exact: true }),
  ).toBeVisible({ timeout: 90000 });
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByLabel("Amount (VND)", { exact: true }),
  ).toHaveValue("83000");
  expect(external).toEqual([]);
  await context.setOffline(false);
});
test("scanned PDF renders and uses local OCR", async ({ page }) => {
  test.setTimeout(150000);
  await start(page);
  const image = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 1200;
    c.height = 850;
    const x = c.getContext("2d")!;
    x.fillStyle = "white";
    x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = "black";
    x.font = "38px Arial";
    [
      "Restaurant Receipt",
      "Merchant: Synthetic Cafe",
      "Date: 03/12/2026 10:30",
      "Total: 83,000 VND",
    ].forEach((t, i) => x.fillText(t, 60, 100 + i * 120));
    return c.toDataURL("image/jpeg", 1).split(",")[1];
  });
  const jpg = Buffer.from(image, "base64"),
    content = "q 600 0 0 425 0 0 cm /Im0 Do Q";
  const buffer = pdfObjects([
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    Buffer.from(
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 425] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>",
    ),
    Buffer.concat([
      Buffer.from(
        `<< /Type /XObject /Subtype /Image /Width 1200 /Height 850 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`,
      ),
      jpg,
      Buffer.from("\nendstream"),
    ]),
    Buffer.from(
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ),
  ]);
  await page.locator("input[type=file]").setInputFiles({
    name: "synthetic-scanned.pdf",
    mimeType: "application/pdf",
    buffer,
  });
  await expect(
    page.getByRole("button", { name: "Review draft", exact: true }),
  ).toBeVisible({ timeout: 90000 });
  await page.getByRole("button", { name: "Review draft", exact: true }).click();
  await expect(
    page.getByRole("dialog").getByLabel("Amount (VND)", { exact: true }),
  ).toHaveValue("83000");
});
test("invalid PDF preserves completed drafts; sensitive text is discarded", async ({
  page,
}) => {
  await start(page);
  await textDraft(page);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  await page.getByRole("button", { name: "Screenshot", exact: true }).click();
  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("invalid"),
  });
  await expect(page.locator(".field-error[role=alert]")).toBeVisible({
    timeout: 60000,
  });
  await expect(
    page.getByRole("button", { name: "Review draft", exact: true }),
  ).toHaveCount(1);
  await page
    .getByRole("button", { name: "Document text", exact: true })
    .click();
  await page
    .getByLabel("Paste document text")
    .fill("OTP: 123456\nReceipt\nTotal: 50000");
  await page
    .getByRole("button", { name: "Create drafts", exact: true })
    .click();
  await expect(page.locator(".field-error[role=alert]")).toContainText(
    "Authentication",
  );
});
test("document review is responsive and accessible in both themes", async ({
  page,
}) => {
  test.setTimeout(150000);
  await start(page);
  const reports = [];
  mkdirSync("../../docs/screenshots", { recursive: true });
  for (const theme of ["light", "dark"]) {
    await page.goto("/#settings");
    await page.getByLabel("Appearance").selectOption(theme);
    await page.goto("/#capture");
    await textDraft(page);
    const d = page.getByRole("dialog");
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      reports.push({ theme, width, violations: result.violations });
      await page.screenshot({
        path: `../../docs/screenshots/documents-030-${theme}-${width}.png`,
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
    await d.getByRole("button", { name: "Cancel", exact: true }).click();
    await page
      .getByRole("button", { name: "Discard all", exact: true })
      .click();
  }
  writeFileSync(
    "../../docs/design/documents-030-accessibility.json",
    JSON.stringify(reports, null, 2),
  );
  expect(reports.flatMap((r) => r.violations)).toEqual([]);
});

test("document metadata and items survive encrypted persistence and portable backup", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByLabel("Passphrase", { exact: true })
    .fill("synthetic document vault");
  await page.getByLabel("Confirm passphrase").fill("synthetic document vault");
  await page.getByRole("button", { name: "Create private vault" }).click();
  await page.goto("/#capture");
  await textDraft(page);
  const d = page.getByRole("dialog");
  await d
    .getByRole("button", { name: "Save transaction", exact: true })
    .click();
  await expect(d).not.toBeVisible();
  const disk = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("SmartExpense");
      request.onsuccess = () => resolve(request.result);
      request.onerror = reject;
    });
    const row = await new Promise((resolve, reject) => {
      const request = db
        .transaction("vault")
        .objectStore("vault")
        .get("primary");
      request.onsuccess = () => resolve(request.result);
      request.onerror = reject;
    });
    db.close();
    return JSON.stringify(row);
  });
  expect(disk).not.toContain("Synthetic Cafe");
  expect(disk).not.toContain("Coffee");
  await page.reload();
  await page
    .getByLabel("Passphrase", { exact: true })
    .fill("synthetic document vault");
  await page.getByRole("button", { name: "Unlock vault" }).click();
  await page.goto("/#transactions");
  await page.getByRole("button", { name: /Synthetic Cafe/ }).click();
  await expect(d.getByLabel("Line items")).toHaveValue(/Cake/);
  await d.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.goto("/#settings");
  await page
    .getByRole("button", { name: "Encrypted backup", exact: true })
    .click();
  await d
    .getByLabel("Passphrase (at least 10 characters)")
    .fill("synthetic document backup");
  const wait = page.waitForEvent("download");
  await d.getByRole("button", { name: "Download backup" }).click();
  const file = await wait;
  const bytes = readFileSync((await file.path())!, "utf8");
  expect(bytes).not.toContain("Coffee");
  const restored = LedgerSchema.parse(
    await unseal(JSON.parse(bytes), "synthetic document backup"),
  );
  expect(restored.transactions[0].document?.items).toHaveLength(2);
  expect(restored.transactions[0].amountMinor).toBe(83000);
  expect(JSON.stringify(restored)).not.toContain("Restaurant Receipt\\n");
});
