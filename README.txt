# ABID AI TRADER V4.0

Educational market-analysis dashboard for manually reviewed Forex candle data.

## Live Forex connection
- Live Forex candle snapshots are fetched on demand from Twelve Data through a Netlify Function.
- Configure the Netlify environment variable TWELVE_DATA_API_KEY with your Twelve Data API key.
- Keep the key private. Do not put it in index.html, GitHub, screenshots, or public messages.
- After changing environment variables or serverless functions, wait for the Netlify deployment to finish.
- Select Live Forex, choose a supported symbol and timeframe, choose "Twelve Data · Live Forex", then press "Connect Live Forex".
- The dashboard fetches up to 250 candles per request. Press Connect again to request a fresh snapshot.
- The selected timeframe refreshes every 5 minutes while the page is open after a successful connection. This consumes provider API quota.
- This is not a continuous tick stream, not a broker chart, and may be limited by the Twelve Data plan, quotas, symbol support, and market availability.

## Supported symbols and timeframes
Symbols: EUR/USD, GBP/USD, USD/JPY, AUD/USD, USD/CAD, USD/CHF, NZD/USD, XAU/USD.
Timeframes: M1, M5, M15, M30, H1, H4.

## Other data options
- CSV OHLC import and paste
- Synthetic demo candles (for interface testing only)
- OTC selection is a label only. No Quotex OTC feed is connected. Never substitute ordinary Forex prices and label them OTC.


## V4.0 market structure and price action
- Detects recent confirmed swing highs/lows and describes structure as bullish HH/HL, bearish LH/LL, or mixed/range.
- Displays the nearest confirmed swing support below price and resistance above price from the currently loaded candle dataset.
- Describes selected latest-candle patterns: doji, bullish/bearish engulfing, hammer/lower rejection, and shooting-star/upper rejection.
- Compares current ATR with the recent median ATR to label volatility low, normal, high, or warming up.
- Checks whether the latest candle has wicked beyond or closed outside the preceding 20-candle range; rejection labels are possible traps, not proof of manipulation.
- These diagnostics are informational and do not independently guarantee or determine a BUY/SELL signal. Results depend on the selected dataset and timeframe.

## V3.3 features
- Optional browser notifications for BUY/SELL signal changes after a previous analysis exists; alerts do not place orders.
- Historical next-candle check reports a chronological final-30% holdout segment using fixed signal rules. It remains a small descriptive test, not a validated strategy.
- Open demo position stores its latest marked price so it can still be manually closed after a page reload, even before a fresh analysis.
- Live Forex analysis notes retain the Twelve Data snapshot label instead of being overwritten with a generic imported-data note.
- Custom pair field is explicitly a label for CSV/manual datasets; the Twelve Data live endpoint accepts only its listed supported symbols.

## V3.1 features
- Paper-trade statistics show closed trade count, wins, losses, win rate, and net virtual P/L; these are descriptive results from the locally stored demo history, not a forecast.
- Open virtual position and virtual balance are saved in browser local storage; data remains local to that browser/device and can be lost if site data is cleared.
- P/L refresh timestamp shows when the latest successful analysis updated the virtual mark. It is not a tick-by-tick live P/L feed.

## V3.0 features
- Manual multi-timeframe scan across M5, M15, and M30. It makes three separate provider requests per scan; use it sparingly to respect API quotas.
- Combined confirmation returns BUY or SELL only when all three timeframes agree; otherwise it returns WAIT.
- Browser-local signal history keeps the latest 30 analysis records on that browser.
- Paper trading simulator uses virtual balance/points only, with ATR-based stop-loss and 2R take-profit. Demo trade history is stored locally in that browser.
- Paper simulator uses simplified quote-price units and does not model broker lot sizes, spreads, commissions, swaps, leverage, contract specifications, or currency conversion.

## Indicators and analysis
- EMA 9/20/50/200, RSI 14, MACD histogram, Bollinger Bands, ATR
- BUY / SELL / WAIT confluence signal
- Simple historical next-candle direction check

## CSV format
timestamp,open,high,low,close,volume
2026-01-01 10:00,1.0800,1.0810,1.0790,1.0805,120

At least 25 candles are needed for analysis; 200 or more rows are recommended to warm up EMA 200.

## Important limitations and risk
- No broker connection and no automatic order execution. Paper trading is a local educational simulator only.
- A BUY/SELL/WAIT output is an indicator-based educational analysis, not a guaranteed prediction or a recommendation to enter a trade.
- Confluence score is not a probability, win rate, or accuracy percentage.
- Historical next-candle check is in-sample and not a validated strategy. It excludes spread, fees, slippage, payout, latency, and execution effects.
- Demo candles are synthetic and are not real market prices.
- OTC data must come from a separate genuine, authorized source; the Twelve Data Forex endpoint is not a Quotex OTC feed.
- Check the data provider's current plan, usage limits, symbol availability, and terms.

V3.2 DEMO RISK GUARD
- Demo simulator allows at most 3 new virtual trades per local calendar day.
- A daily virtual loss lock blocks new demo trades after virtual P/L reaches -2% of the saved start-of-day virtual balance.
- Today's virtual P/L includes realized closed-trade P/L and the open demo position's current marked P/L.
- The guard is local-browser practice protection only; it is not a broker risk control and does not guarantee trading safety or performance.
- Daily guard state and trade history are stored in this browser's localStorage. Clearing browser data resets locally stored history/state.
- No real-money orders, broker execution, or automatic trading are implemented.


## Local smoke tests
With Node.js 18 or newer, run the built-in test suite from the repository root:

```bash
node --test
```

The API smoke tests cover missing API-key handling, unsupported symbol/timeframe rejection, candle normalization, API-key privacy in responses, and dashboard script/safety labels. The browser smoke tests use headless Chromium to load demo candles, run analysis, check desktop/mobile layout behavior, and verify key simulator controls. They do not call Twelve Data or spend provider credits. GitHub Actions runs both suites on pushes to the V3.3 completion branch and pull requests targeting main.

V3.3 SIGNAL GENERATOR UPDATE
- The main Generate BUY / SELL Signal button runs the selected candle analysis and displays BUY, SELL, or WAIT.
- For Live Forex with Twelve Data selected, Generate Signal also fetches separate M1, M5, and M15 snapshots and shows each timeframe plus a combined result.
- The combined result is BUY only when all three timeframes say BUY, SELL only when all three say SELL, otherwise WAIT.
- Imported CSV, pasted OHLC, and synthetic demo data can only produce a signal for the loaded dataset/timeframe; they cannot be treated as three independent timeframe feeds. The dashboard clearly reports that limitation.
- Indicative entry uses the latest candle close; stop uses 1.5 × ATR and target uses 2R. These are educational reference levels, not executable broker prices or a promise of outcome.
- Each Generate Signal live MTF scan uses three additional Twelve Data requests. Provider quotas and rate limits apply.
- Supported signal timeframes are M1, M5, and M15. No automatic broker order execution is included.
