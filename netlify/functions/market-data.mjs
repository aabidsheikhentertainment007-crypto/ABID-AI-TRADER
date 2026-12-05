import { requireOwner } from "./_shared/owner-auth.mjs";

const ALLOWED_SYMBOLS = new Set(["EUR/USD","GBP/USD","USD/JPY","AUD/USD","USD/CAD","USD/CHF","NZD/USD","XAU/USD"]);
const INTERVALS = new Set(["1min","5min","15min","30min","1h","4h"]);

export const handler = async (event) => {
  const denied = requireOwner(event);
  if (denied) return denied;
  const key = process.env.TWELVE_DATA_API_KEY;
  if (!key) {
    return { statusCode: 503, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Server API key is not configured. Add TWELVE_DATA_API_KEY in Netlify environment variables and redeploy." }) };
  }

  const params = event.queryStringParameters || {};
  const symbol = (params.symbol || "EUR/USD").toUpperCase();
  const interval = (params.interval || "5min").toLowerCase();

  if (!ALLOWED_SYMBOLS.has(symbol) || !INTERVALS.has(interval)) {
    return { statusCode: 400, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Unsupported symbol or timeframe." }) };
  }

  const endpoint = new URL("https://api.twelvedata.com/time_series");
  endpoint.searchParams.set("symbol", symbol);
  endpoint.searchParams.set("interval", interval);
  endpoint.searchParams.set("outputsize", "250");
  endpoint.searchParams.set("apikey", key);

  try {
    const upstream = await fetch(endpoint, { headers: { "Accept": "application/json" } });
    const payload = await upstream.json();

    if (!upstream.ok || payload.status === "error" || !Array.isArray(payload.values)) {
      const message = payload.message || payload.code || "The data provider did not return candle data.";
      return { statusCode: upstream.status >= 400 ? upstream.status : 502, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: String(message) }) };
    }

    const candles = payload.values.slice().reverse().map((v) => ({
      time: v.datetime,
      open: Number(v.open),
      high: Number(v.high),
      low: Number(v.low),
      close: Number(v.close),
      volume: Number(v.volume || 0)
    })).filter((c) => [c.open,c.high,c.low,c.close].every(Number.isFinite));

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
      body: JSON.stringify({ source: "Twelve Data", symbol, interval, timezone: payload.meta?.timezone || null, candles })
    };
  } catch {
    return { statusCode: 502, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ error: "Unable to reach the market data provider. Please retry." }) };
  }
};