const ALLOWED_SYMBOLS = new Set(["EUR/USD","GBP/USD","USD/JPY","AUD/USD","USD/CAD","USD/CHF","NZD/USD","XAU/USD"]);
const INTERVALS = new Set(["1min","5min","15min","30min","1h","4h"]);

export default async (request) => {
  const key = Netlify.env.get("TWELVE_DATA_API_KEY");
  if (!key) {
    return Response.json({ error: "Server API key is not configured. Add TWELVE_DATA_API_KEY in Netlify environment variables and redeploy." }, { status: 503 });
  }

  const url = new URL(request.url);
  const symbol = (url.searchParams.get("symbol") || "EUR/USD").toUpperCase();
  const interval = (url.searchParams.get("interval") || "5min").toLowerCase();

  if (!ALLOWED_SYMBOLS.has(symbol) || !INTERVALS.has(interval)) {
    return Response.json({ error: "Unsupported symbol or timeframe." }, { status: 400 });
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
      return Response.json({ error: String(message) }, { status: upstream.status >= 400 ? upstream.status : 502 });
    }

    const candles = payload.values.slice().reverse().map((v) => ({
      time: v.datetime,
      open: Number(v.open),
      high: Number(v.high),
      low: Number(v.low),
      close: Number(v.close),
      volume: Number(v.volume || 0)
    })).filter((c) => [c.open,c.high,c.low,c.close].every(Number.isFinite));

    return Response.json({
      source: "Twelve Data",
      symbol,
      interval,
      timezone: payload.meta?.timezone || null,
      candles
    }, {
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    return Response.json({ error: "Unable to reach the market data provider. Please retry." }, { status: 502 });
  }
};