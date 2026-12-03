import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { handler } from "../netlify/functions/market-data.mjs";

const json = (response) => JSON.parse(response.body);

test("market endpoint rejects missing server API key", async () => {
  const previous = process.env.TWELVE_DATA_API_KEY;
  delete process.env.TWELVE_DATA_API_KEY;
  try {
    const response = await handler({ queryStringParameters: {} });
    assert.equal(response.statusCode, 503);
    assert.match(json(response).error, /API key is not configured/i);
  } finally {
    if (previous === undefined) delete process.env.TWELVE_DATA_API_KEY;
    else process.env.TWELVE_DATA_API_KEY = previous;
  }
});

test("market endpoint rejects unsupported symbol and timeframe before provider call", async () => {
  process.env.TWELVE_DATA_API_KEY = "test-only-key";
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("should not fetch"); };
  try {
    const badSymbol = await handler({ queryStringParameters: { symbol: "BTC/USD", interval: "5min" } });
    const badInterval = await handler({ queryStringParameters: { symbol: "EUR/USD", interval: "2min" } });
    assert.equal(badSymbol.statusCode, 400);
    assert.equal(badInterval.statusCode, 400);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("market endpoint normalizes provider candles and keeps API key private", async () => {
  process.env.TWELVE_DATA_API_KEY = "test-only-key";
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = new URL(url);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        meta: { timezone: "UTC" },
        values: [
          { datetime: "2026-12-03 10:05:00", open: "1.2", high: "1.3", low: "1.1", close: "1.25", volume: "10" },
          { datetime: "2026-12-03 10:00:00", open: "1.1", high: "1.2", low: "1.0", close: "1.15", volume: null }
        ]
      })
    };
  };
  try {
    const response = await handler({ queryStringParameters: { symbol: "EUR/USD", interval: "5min" } });
    const body = json(response);
    assert.equal(response.statusCode, 200);
    assert.equal(requestedUrl.searchParams.get("outputsize"), "250");
    assert.equal(requestedUrl.searchParams.get("apikey"), "test-only-key");
    assert.equal(body.candles.length, 2);
    assert.equal(body.candles[0].time, "2026-12-03 10:00:00");
    assert.equal(body.candles[0].close, 1.15);
    assert.equal(body.candles[1].close, 1.25);
    assert.equal(JSON.stringify(body).includes("test-only-key"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("dashboard JavaScript parses and core safety labels remain present", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const start = html.indexOf("<script>") + "<script>".length;
  const end = html.indexOf("</script>", start);
  assert.ok(start >= "<script>".length && end > start, "inline dashboard script exists");
  assert.doesNotThrow(() => new Function(html.slice(start, end)));
  assert.match(html, /ABID AI TRADER V4\.0/);\n  assert.match(html, /function priceAction\\(/);\n  assert.match(html, /paStructure/);\n  assert.match(html, /paBreakout/);
  assert.match(html, /Twelve Data/);
  assert.match(html, /not OTC/i);
  assert.match(html, /Enable browser alerts/);
  assert.match(html, /paperGuardStatus/);
  assert.doesNotMatch(html, /TWELVE_DATA_API_KEY/);
});
