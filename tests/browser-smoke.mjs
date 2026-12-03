import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const server = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
const browser = await chromium.launch({ headless: true });

test("dashboard loads, demo candles analyze, and desktop/mobile layouts render", async () => {
  const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(`http://127.0.0.1:${address.port}`);
  await page.getByRole("heading", { name: /ABID AI TRADER/i }).waitFor();
  await page.locator("#demoBtn").click();
  await page.locator("#analyzeBtn").click();
  await page.waitForFunction(() => Number(document.querySelector("#candleCount")?.textContent) > 0);
  assert.ok(Number(await page.locator("#candleCount").textContent) >= 200);
  assert.notEqual((await page.locator("#lastClose").textContent).trim(), "—");
  assert.notEqual((await page.locator("#signal").textContent).trim(), "");
  const desktopGrid = await page.locator(".grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  assert.ok(desktopGrid.split(" ").length >= 2, "desktop dashboard should use multiple columns");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(100);
  const mobileGrid = await page.locator(".grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  assert.equal(mobileGrid.split(" ").length, 1, "mobile dashboard should stack panels");
  assert.deepEqual(pageErrors, [], "dashboard should not emit uncaught browser errors");
  await page.close();
});

test("paper simulator controls and risk guard are present", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto(`http://127.0.0.1:${address.port}`);
  assert.equal(await page.locator("#paperOpen").count(), 1);
  assert.equal(await page.locator("#paperClose").count(), 1);
  assert.equal(await page.locator("#paperGuardStatus").textContent().then((s) => s.trim()), "READY");
  assert.equal(await page.locator("#mtfBtn").count(), 1);
  assert.equal(await page.locator("#alertsBtn").count(), 1);
  await page.close();
});

await browser.close();
await new Promise((resolve) => server.close(resolve));
