import test from 'node:test';
import assert from 'node:assert/strict';
import { handler } from '../netlify/functions/otc-market-data.mjs';
import { createOwnerSessionToken } from '../netlify/functions/_shared/owner-auth.mjs';
process.env.OWNER_EMAIL = 'owner@example.test';
process.env.OWNER_SESSION_SECRET = 'test-session-secret-that-is-long-enough-32chars';
const ownerCookie = 'abid_owner_session=' + createOwnerSessionToken(process.env.OWNER_EMAIL, process.env.OWNER_SESSION_SECRET);

const oldKey = process.env.OTCHARTS_API_KEY;
const oldFetch = globalThis.fetch;

test('Quotex OTC endpoint blocks requests without owner authentication', async () => {
  const response = await handler({ queryStringParameters: { symbol: 'EURUSD_otc', timeframe: 'M1' } });
  assert.equal(response.statusCode, 401);
  assert.match(JSON.parse(response.body).error, /Owner login required/);
});

test('Quotex OTC endpoint clearly reports missing server key', async () => {
  delete process.env.OTCHARTS_API_KEY;
  const response = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'EURUSD_otc', timeframe: 'M1' } });
  assert.equal(response.statusCode, 503);
  assert.match(JSON.parse(response.body).error, /OTCHARTS_API_KEY/);
});

test('Quotex OTC endpoint rejects unsupported symbols and timeframes', async () => {
  process.env.OTCHARTS_API_KEY = 'test-otc-key';
  const badSymbol = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'FAKE_otc', timeframe: 'M1' } });
  const badTimeframe = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'EURUSD_otc', timeframe: 'M30' } });
  assert.equal(badSymbol.statusCode, 400);
  assert.equal(badTimeframe.statusCode, 400);
});

test('Quotex OTC endpoint requests only the Quotex book and normalizes candles', async () => {
  process.env.OTCHARTS_API_KEY = 'test-otc-key';
  let requestedUrl, requestedHeaders;
  globalThis.fetch = async (url, options) => {
    requestedUrl = new URL(url);
    requestedHeaders = options.headers;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        open: true,
        gaps: { runs: 0, missingBars: 0 },
        candles: Array.from({ length: 220 }, (_, i) => ({
          time: 1790000000 + i * 60, open: 1.1 + i / 100000,
          high: 1.101 + i / 100000, low: 1.099 + i / 100000,
          close: 1.1005 + i / 100000, volume: 12
        }))
      })
    };
  };
  try {
    const response = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'EURUSD_otc', timeframe: 'M1' } });
    const body = JSON.parse(response.body);
    assert.equal(response.statusCode, 200);
    assert.equal(body.venue, 'quotex');
    assert.equal(body.candles.length, 220);
    assert.equal(body.candles[0].time, new Date(1790000000 * 1000).toISOString());
    assert.equal(requestedUrl.searchParams.get('venue'), 'quotex');
    assert.equal(requestedUrl.searchParams.get('tf'), '60');
    assert.equal(requestedHeaders.Authorization, 'Bearer test-otc-key');
    assert.ok(!response.body.includes('test-otc-key'));
    assert.equal(response.headers['Cache-Control'], 'no-store');
  } finally {
    globalThis.fetch = oldFetch;
  }
});

test('closed OTC symbols are blocked before analysis', async () => {
  process.env.OTCHARTS_API_KEY = 'test-otc-key';
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ open: false, candles: [] }) });
  try {
    const response = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'EURUSD_otc', timeframe: 'M5' } });
    assert.equal(response.statusCode, 409);
    assert.equal(JSON.parse(response.body).isOpen, false);
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.OTCHARTS_API_KEY;
    else process.env.OTCHARTS_API_KEY = oldKey;
  }
});
