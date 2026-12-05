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
Dashboard timeframe choices: M1, M5, M15 only. The server endpoint also accepts 30min, 1h and 4h for internal/API compatibility.

## Other data options
- CSV OHLC import and paste
- Synthetic demo candles (for interface testing only)
- Quotex OTC has a separate independent read-only data adapter. It requires the OTCHARTS_API_KEY environment variable; without it the endpoint returns a clear not-configured error. Never substitute ordinary Forex prices and label them OTC.


## V4.0 upgrades (built from the V3.1 dashboard)
- Candlestick OHLC chart for the latest 70 loaded candles.
- Market structure description from confirmed swing highs/lows: bullish HH/HL, bearish LH/LL, or mixed/range.
- Nearest confirmed swing support and resistance, selected candle pattern descriptions, ATR-based volatility regime, and 20-candle range-break / rejection warnings.
- Generate M1/M5/M15 signal requests three separate Twelve Data snapshots and requires all three BUY or all three SELL for a combined direction; otherwise the result is WAIT. At least 200 candles per timeframe are required for EMA200. On full agreement, it displays an indicative entry from M5 close, a 1.5 ATR stop, a 2R target, and stores the combined result in local signal history.
- Chronological holdout backtest uses the final 30% of candles after a 200-candle EMA warm-up. It simulates entry at signal close, 1.5 ATR stop, 2R target, and a maximum 10-candle holding period. If stop and target are both crossed in one candle, stop is counted first.
- Backtest reports trade count, wins/losses, win rate, expectancy in R, profit factor, maximum drawdown in R, and skipped signals.
- Backtest is a simplified historical simulation. It excludes spreads, commissions, slippage, latency, broker execution and OTC payout rules. Results are descriptive and do not establish future performance.

## V3.1 features
- Paper-trade statistics show closed trade count, wins, losses, win rate, and net virtual P/L; these are descriptive results from the locally stored demo history, not a forecast.
- Open virtual position and virtual balance are saved in browser local storage; an open demo position can be manually closed after a page reload using its last stored mark or entry if no fresh candle has loaded. Data remains local to that browser/device and can be lost if site data is cleared.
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


## Quotex OTC data connection (third-party, read-only)
- Quotex does not publish an official developer API. This project uses the independent OTCharts read-only market-data API; it is not affiliated with or endorsed by Quotex.
- Create an OTCharts account, verify the email, create an API key, and choose the Quotex book. Official provider documentation: https://otcharts.com/api and https://otcharts.com/quotex-api.
- Add the key in Netlify Site configuration -> Environment variables as `OTCHARTS_API_KEY`. Never paste the key into GitHub, the browser, or chat. Redeploy after adding the variable.
- Select OTC in Market Engine, choose one of the available OTC symbols, keep Data Source on the live option, and tap Connect Quotex OTC. The app requests a single candle snapshot; it does not poll OTC automatically.
- The M1/M5/M15 scan makes three additional candle requests. The free OTCharts trial is limited to one chosen book, five instruments, 200 requests in its first month, and has no live stream. Check your provider usage before repeated scans; paid plans may be needed for ongoing use.
- Supported starter symbols in this dashboard: EURUSD_otc, GBPUSD_otc, USDJPY_otc, BTCUSD_otc, AUDUSD_otc. The provider's live catalogue and account permissions may differ.
- Closed symbols or feeds reporting missing candles are blocked from signal generation. A closed OTC instrument may still show quotes; it must not be treated as tradable.
- OTC prices are broker-specific synthetic quotes and can differ from interbank Forex. They are not interchangeable with Twelve Data Forex candles.
- This is market data only. No broker login, Quotex session token, order placement, or real-money execution is implemented.

## Android and iPhone installation
- The site is configured as a Progressive Web App (PWA), with a web manifest, SVG app icon, dedicated 180x180 PNG iPhone/iPad home-screen icon, offline app-shell cache, standalone display mode, and mobile safe-area/touch sizing.
- Android: open the deployed site in Chrome, tap Install app when shown (or browser menu -> Install app / Add to Home Screen).
- iPhone: open the deployed HTTPS site in Safari (not an in-app browser), tap Share -> Add to Home Screen -> Add. Launch it from the new home-screen icon.
- iPad: use Safari -> Share -> Add to Home Screen. On iPadOS desktop browsing mode, install support is detected using touch capability as well.
- Keep the service worker enabled. On a new deployment, open the site online once so the updated app shell can refresh. The service worker uses network-first navigation with a cached fallback; live API data still needs internet.
- Offline mode can reopen the app shell, but live Forex/OTC data requests require an internet connection. Saved demo data and browser-local paper-trade history stay on that device/browser.

## Owner login and security (V4.0)
- The dashboard now opens behind an owner login screen. Use one owner email and password; no public registration is provided.
- The login function stores no plaintext password. Generate a salted scrypt hash locally by running `node scripts/create-owner-password-hash.mjs` in a terminal and entering a strong password (minimum 14 characters).
- In Netlify environment variables, add:
  - `OWNER_EMAIL`: the owner's login email.
  - `OWNER_PASSWORD_HASH`: the complete salt:hash output from the local generator.
  - `OWNER_SESSION_SECRET`: a random secret of at least 32 characters. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
- Never send the password, hash, or session secret in chat, screenshots, or GitHub files. Keep them only in Netlify environment variables.
- The login uses an HttpOnly, Secure, SameSite=Strict session cookie with an 8-hour expiry. Logout clears the cookie.
- Both Forex and OTC market-data serverless endpoints reject requests without a valid owner session. API keys remain server-side.
- After setting these variables, deploy the V4.0 branch before expecting login to work. The currently published V3.1 site is unchanged until deployment.
- This is a single-owner login, not a multi-user account system. Use a unique strong password and keep your Netlify account protected with multi-factor authentication.
