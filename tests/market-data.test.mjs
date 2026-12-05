import test from 'node:test';
import assert from 'node:assert/strict';
import { handler } from '../netlify/functions/market-data.mjs';
import { createOwnerSessionToken } from '../netlify/functions/_shared/owner-auth.mjs';
process.env.OWNER_EMAIL = 'owner@example.test';
process.env.OWNER_SESSION_SECRET = 'test-session-secret-that-is-long-enough-32chars';
const ownerCookie = 'abid_owner_session=' + createOwnerSessionToken(process.env.OWNER_EMAIL, process.env.OWNER_SESSION_SECRET);

test('market data endpoint blocks requests without owner authentication', async () => {
  const response = await handler({ queryStringParameters: { symbol: 'EUR/USD', interval: '1min' } });
  assert.equal(response.statusCode, 401);
  assert.match(JSON.parse(response.body).error, /Owner login required/);
});

test('market data endpoint reports a missing server key without exposing secrets', async () => {
  const oldKey = process.env.TWELVE_DATA_API_KEY;
  delete process.env.TWELVE_DATA_API_KEY;
  try {
    const response = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'EUR/USD', interval: '1min' } });
    assert.equal(response.statusCode, 503);
    assert.match(JSON.parse(response.body).error, /TWELVE_DATA_API_KEY/);
    assert.ok(!response.body.includes('test-key'));
  } finally {
    if (oldKey === undefined) delete process.env.TWELVE_DATA_API_KEY;
    else process.env.TWELVE_DATA_API_KEY = oldKey;
  }
});

test('market data endpoint rejects unsupported symbols and intervals', async () => {
  const oldKey = process.env.TWELVE_DATA_API_KEY;
  process.env.TWELVE_DATA_API_KEY = 'test-key';
  try {
    const badSymbol = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'FAKE/PAIR', interval: '1min' } });
    const badInterval = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'EUR/USD', interval: '1day' } });
    assert.equal(badSymbol.statusCode, 400);
    assert.equal(badInterval.statusCode, 400);
  } finally {
    if (oldKey === undefined) delete process.env.TWELVE_DATA_API_KEY;
    else process.env.TWELVE_DATA_API_KEY = oldKey;
  }
});

test('market data endpoint normalizes provider candles and keeps the API key server-side', async () => {
  const oldKey = process.env.TWELVE_DATA_API_KEY;
  const oldFetch = globalThis.fetch;
  process.env.TWELVE_DATA_API_KEY = 'test-key';
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = new URL(url);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        meta: { timezone: 'UTC' },
        values: [
          { datetime: '2026-12-03 10:05:00', open: '1.2', high: '1.4', low: '1.1', close: '1.3', volume: '20' },
          { datetime: '2026-12-03 10:00:00', open: '1.1', high: '1.3', low: '1.0', close: '1.2', volume: '10' }
        ]
      })
    };
  };
  try {
    const response = await handler({ headers: { cookie: ownerCookie }, queryStringParameters: { symbol: 'EUR/USD', interval: '1min' } });
    const body = JSON.parse(response.body);
    assert.equal(response.statusCode, 200);
    assert.equal(body.source, 'Twelve Data');
    assert.deepEqual(body.candles.map(c => c.time), ['2026-12-03 10:00:00', '2026-12-03 10:05:00']);
    assert.equal(body.candles[0].open, 1.1);
    assert.equal(body.candles[1].volume, 20);
    assert.equal(requestedUrl.searchParams.get('apikey'), 'test-key');
    assert.ok(!response.body.includes('test-key'));
    assert.equal(response.headers['Cache-Control'], 'no-store');
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.TWELVE_DATA_API_KEY;
    else process.env.TWELVE_DATA_API_KEY = oldKey;
  }
});
