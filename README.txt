# ABID AI TRADER V2.0

Professional educational market-analysis dashboard.

## Included
- Separate Live Forex / OTC market selection labels
- CSV OHLC import and paste
- Demo synthetic candles (clearly labelled)
- EMA 9/20/50/200, RSI 14, MACD histogram, Bollinger Bands, ATR
- BUY / SELL / WAIT confluence signal
- Simple historical next-candle direction check
- Responsive chart and mobile layout

## CSV format
timestamp,open,high,low,close,volume
2026-01-01 10:00,1.0800,1.0810,1.0790,1.0805,120

At least 25 rows are needed for analysis; 200 or more rows are recommended to warm up EMA 200.

## Important limitations
- No live market feed or broker connection is included.
- Market selector does not create a data feed. Import verified data that matches the selected market.
- OTC data must be sourced separately; do not substitute regular Forex prices for OTC.
- Demo candles are synthetic, randomly generated and are not real market prices.
- Backtest is a simple in-sample next-candle direction check, not a validated strategy. It excludes spread, fees, slippage, payout and execution effects.
- Signal score is a confluence score, not a probability or guaranteed accuracy.
- Analysis only; no order execution.
