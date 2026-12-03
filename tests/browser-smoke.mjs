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

test("dashboard desktop/mobile behavior and paper controls", async (t) => {
  const browser = await chromium.launch({ headless: true });
  try {
    await t.test("demo data loads and analyzes without browser errors", async () => {
      const page = await browser.newPage({ viewport: { width: 1365, height: 900 } });
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      await page.goto(`http://127.0.0.1:${address.port}`);
      await page.getByRole("heading", { name: /ABID AI TRADER/i }).waitFor();
      await page.locator("#demoBtn").click();
      await page.locator("#analyzeBtn").click();
      await page.waitForFunction(() => Number(document.querySelector("#candleCount")?.textContent) > 0);
      const loadedCount = Number((await page.locator("#candleCount").textContent()).trim());
      assert.ok(loadedCount >= 25, `expected at least 25 analyzed candles, got ${loadedCount}`);
      assert.notEqual((await page.locator("#lastClose").textContent()).trim(), "—");
      assert.notEqual((await page.locator("#signal").textContent()).trim(), "");
      assert.notEqual((await page.locator("#signalTf").textContent()).trim(), "—");
      assert.equal(await page.locator("#signalEntry").count(), 1);
      assert.equal(await page.locator("#signalStop").count(), 1);
      assert.equal(await page.locator("#signalTarget").count(), 1);
      for (const id of ["paStructure", "paSupport", "paResistance", "paVolatility", "paPattern", "paBreakout"]) {
        assert.notEqual((await page.locator("#" + id).textContent()).trim(), "—", id + " should render after analysis");
      }
      assert.match((await page.locator("#mtfStatus").textContent()).trim(), /Only .* dataset analyzed/);
      assert.equal(await page.locator("#mtfM1").count(), 1);
      assert.equal(await page.locator("#mtfM5").count(), 1);
      assert.equal(await page.locator("#mtfM15").count(), 1);
      const desktopGrid = await page.locator(".grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
      assert.ok(desktopGrid.split(" ").length >= 2, "desktop dashboard should use multiple columns");
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(100);
      const mobileGrid = await page.locator(".grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
      assert.equal(mobileGrid.split(" ").length, 1, "mobile dashboard should stack panels");
      assert.deepEqual(pageErrors, [], "dashboard should not emit uncaught browser errors");
      await page.close();
    });
    await t.test("paper simulator, risk guard, MTF and alert controls exist", async () => {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.goto(`http://127.0.0.1:${address.port}`);
      assert.equal(await page.locator("#paperOpen").count(), 1);
      assert.equal(await page.locator("#paperClose").count(), 1);
      assert.equal((await page.locator("#paperGuardStatus").textContent()).trim(), "READY");
      assert.equal(await page.locator("#mtfBtn").count(), 1);
      assert.equal(await page.locator("#alertsBtn").count(), 1);
      await page.close();
    });
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
