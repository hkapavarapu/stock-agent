# Stock Agent

An autonomous daily stock & ETF market analytics engine. Every trading morning it scans the S&P 500, Nasdaq 100, and a curated ETF list, scores each ticker across 10 quantitative signals, and produces a ranked Markdown + JSON report of the **top 5 stocks and top 3 ETFs** for short-term (1–10 trading day) opportunities — with explicit entry zones, stop-losses, targets, and rationale.

No paid API key required. Uses `yfinance`, `pandas_ta`, `feedparser`, and `vaderSentiment`.

---

## Quickstart

```bash
git clone <repo>
cd stock-agent
pip install -e .
python -m stock_agent.run
```

The report lands at `reports/YYYY-MM-DD.md` (plus a JSON sidecar at `reports/YYYY-MM-DD.json`).

---

## Where the Report Lands

```
reports/
├── 2026-05-14.md     ← Daily Markdown report
├── 2026-05-14.json   ← Machine-readable JSON
└── backtest_*.csv    ← Backtest results (if run)
```

Open `reports/YYYY-MM-DD.md` in any Markdown viewer. It contains:

1. **Market regime** (Risk-On / Neutral / Risk-Off)
2. **Macro snapshot** — VIX, SPY/QQQ/TLT/UUP 5-day returns, sector heatmap
3. **Top 5 stock picks** with entry zone, stop-loss, target, R/R, rationale
4. **Top 3 ETF picks** (ranked separately)
5. **Watchlist** — next 10 names with score and RSI
6. **Earnings this week** — any upcoming binary events in picks/watchlist
7. **Risk notes** — vetoes triggered, market caveats

---

## CLI Reference

```bash
# Run for today
python -m stock_agent.run

# Run for a specific date
python -m stock_agent.run --date 2026-05-12

# Dry-run: print to stdout, write nothing
python -m stock_agent.run --dry-run

# Skip caches (force fresh data)
python -m stock_agent.run --no-cache

# Backtest over a historical range
python -m stock_agent.run --backtest --start 2026-01-01 --end 2026-04-30
```

---

## Scheduling

### 1. APScheduler (in-process, persistent)

```bash
python -m stock_agent.schedule
```

Runs at **07:30 ET Mon–Fri**, automatically skipping US market holidays. Recommended deployment under `tmux`:

```bash
tmux new -s stock-agent
python -m stock_agent.schedule
# Ctrl+B D to detach
```

Or as a **systemd** service (`/etc/systemd/system/stock-agent.service`):

```ini
[Unit]
Description=Stock Agent Daily Runner
After=network.target

[Service]
Type=simple
WorkingDirectory=/path/to/stock-agent
ExecStart=/usr/bin/python -m stock_agent.schedule
Restart=always

[Install]
WantedBy=multi-user.target
```

### 2. GitHub Actions

The workflow at `.github/workflows/daily.yml` runs on a cron schedule (`30 11 * * 1-5` UTC ≈ 07:30 ET) and commits the report back to the repo.

### 3. Cron

```
30 7 * * 1-5 cd /path/to/stock-agent && /usr/bin/python -m stock_agent.run >> logs/cron.log 2>&1
```

---

## Backtesting

```bash
python -m stock_agent.run --backtest --start 2026-01-01 --end 2026-04-30
```

Iterates every trading day in the range with **no lookahead** (data sliced to each as-of date), records picks, and evaluates 1d/5d/10d forward returns. Outputs:

```
reports/backtest_2026-01-01_2026-04-30.csv
```

Columns: `date, ticker, score, signal values, fwd_1d, fwd_5d, fwd_10d, hit_rate_5d_%,  sharpe_5d, max_dd_5d_%`

---

## Tuning Weights

Edit `config.yaml` — the `weights:` section controls the composite score formula:

```yaml
weights:
  mom_5d: 0.18       # 5-day momentum (cross-sectional percentile rank)
  mom_20d: 0.12      # 20-day momentum
  rs_spy: 0.15       # Relative strength vs SPY
  rsi_14: 0.10       # RSI score (sweet spot 50–70)
  macd_cross: 0.10   # MACD crossover/position
  vol_surge: 0.08    # Volume surge vs 20-day avg
  breakout_52w: 0.08 # Proximity to 52-week high
  news_sentiment: 0.07
  earnings_flag: 0.05
  sector_strength: 0.07
```

Weights must sum to 1.0. After changes, re-run to validate.

---

## Running Tests

```bash
pip install -e ".[dev]"
pytest
```

---

## Disclaimer

> **This report is generated automatically for informational and educational purposes only. It is not financial advice, not a recommendation, and not a solicitation to buy or sell any security. Past performance does not predict future results. The signals used here are statistical heuristics that fail regularly. Markets can and do move against any setup, especially short-term. You are solely responsible for your own investment decisions. Consult a licensed financial advisor before acting. The author and operator of this agent accept no liability for losses incurred from use of this output.**

---

## Honest Limitations

- **Free data is delayed and imperfect.** Yahoo Finance data via `yfinance` may have gaps, adjustments, or intraday inaccuracies. Do not use for live order routing.
- **Sentiment is noisy.** VADER headline sentiment is a blunt instrument; it misses sarcasm, context, and relevance.
- **Short-term trading is hard.** The majority of short-term signals revert or fail. Hit rates above 55% over large samples are rare even for professional quantitative funds.
- **No slippage or commissions modeled.** Backtest returns are gross; real returns will be lower.
- **Wikipedia tables change.** The S&P 500 / Nasdaq 100 universe parser may break if Wikipedia restructures their tables.
- **yfinance rate limits.** Fetching 600+ tickers can trigger Yahoo Finance throttling. The agent retries and caches aggressively, but a first run on a fresh machine may take several minutes.
- **Earnings dates are approximate.** `yfinance` earnings calendars are sourced from Yahoo, which sometimes has wrong or missing dates. Always verify before trading into an earnings event.
