import { requireOwner } from "./_shared/owner-auth.mjs";

const SYMBOLS = new Set(["EURUSD_otc","GBPUSD_otc","USDJPY_otc","BTCUSD_otc","AUDUSD_otc"]);
const TIMEFRAMES = new Map([["M1",60],["M5",300],["M15",900]]);

export const handler = async (event) => {
  const denied = requireOwner(event);
  if (denied) return denied;
  const key = process.env.OTCHARTS_API_KEY;
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  if (!key) {
    return { statusCode: 503, headers, body: JSON.stringify({ error: "Quotex OTC is not configured. Add OTCHARTS_API_KEY in Netlify environment variables, then redeploy." }) };
  }
  const params = event.queryStringParameters || {};
  const symbol = String(params.symbol || "EURUSD_otc");
  const timeframe = String(params.timeframe || "M5").toUpperCase();
  const tf = TIMEFRAMES.get(timeframe);
  if (!SYMBOLS.has(symbol) || !tf) {
    return { statusCode: 400, headers, body: JSON.stringify({ error: "Unsupported Quotex OTC symbol or timeframe. Allowed timeframes: M1, M5, M15." }) };
  }
  const endpoint = new URL("https://otcharts.com/v1/candles");
  endpoint.searchParams.set("venue", "quotex");
  endpoint.searchParams.set("symbol", symbol);
  endpoint.searchParams.set("tf", String(tf));
  endpoint.searchParams.set("limit", "250");
  try {
    const upstream = await fetch(endpoint, { headers: { "Authorization": "Bearer " + key, "Accept": "application/json" } });
    const payload = await upstream.json();
    if (!upstream.ok || !Array.isArray(payload.candles)) {
      const message = payload.error || payload.message || "OTC provider did not return candle data.";
      return { statusCode: upstream.status >= 400 ? upstream.status : 502, headers, body: JSON.stringify({ error: String(message) }) };
    }
    if (payload.open === false) {
      return { statusCode: 409, headers, body: JSON.stringify({ error: "This Quotex OTC instrument is currently closed. No signal was generated.", isOpen: false, symbol }) };
    }
    const candles = payload.candles.map((c) => ({
      time: new Date(Number(c.time) * 1000).toISOString(),
      open: Number(c.open), high: Number(c.high), low: Number(c.low), close: Number(c.close),
      volume: Number(c.volume || 0)
    })).filter((c) => [c.open,c.high,c.low,c.close].every(Number.isFinite) && Number.isFinite(Date.parse(c.time))).sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
    if (candles.length < 25) {
      return { statusCode: 502, headers, body: JSON.stringify({ error: "OTC provider returned fewer than 25 valid candles. Try again later." }) };
    }
    return { statusCode: 200, headers, body: JSON.stringify({
      source: "OTCharts · Quotex OTC (independent read-only feed)",
      venue: "quotex", symbol, timeframe, intervalSeconds: tf, isOpen: payload.open !== false,
      gaps: payload.gaps || null, candles
    }) };
  } catch {
    return { statusCode: 502, headers, body: JSON.stringify({ error: "Unable to reach the OTC market-data provider. Please retry." }) };
  }
};
