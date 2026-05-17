from __future__ import annotations

import csv
from datetime import date, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

from stock_agent.config import cfg
from stock_agent.utils.calendar import trading_days_between
from stock_agent.utils.logging import get_logger, setup_logging

log = get_logger("backtest")


def _forward_return(prices_df: pd.DataFrame, as_of: date, n_days: int) -> float | None:
    """Compute n-day forward return from as_of using prices_df."""
    if prices_df is None or prices_df.empty:
        return None
    fut_rows = prices_df[prices_df.index.date > as_of]
    if len(fut_rows) < n_days:
        return None
    entry = float(prices_df[prices_df.index.date <= as_of]["Close"].iloc[-1])
    exit_price = float(fut_rows.iloc[n_days - 1]["Close"])
    return (exit_price / entry - 1) * 100


def run_backtest(start: date, end: date) -> None:
    setup_logging(cfg.logs_dir_path())
    log.info(f"Backtest {start} → {end}")

    from stock_agent.data.earnings import fetch_earnings_batch, days_to_earnings
    from stock_agent.data.fundamentals import fetch_info_batch
    from stock_agent.data.macro import fetch_macro, SECTOR_ETFS
    from stock_agent.data.news import fetch_headlines_batch
    from stock_agent.data.prices import fetch_prices, fetch_prices_batch
    from stock_agent.scoring import build_scores, top_picks
    from stock_agent.screen import screen_tickers
    from stock_agent.signals.momentum import compute_return
    from stock_agent.universe import get_etf_universe, get_stock_universe

    trading_days = trading_days_between(start, end)
    log.info(f"{len(trading_days)} trading days to backtest")

    # Fetch all prices once (up to end + 15 trading days for forward returns)
    lookahead_end = end + timedelta(days=25)
    stock_tickers = get_stock_universe()
    etf_tickers = get_etf_universe()
    all_tickers = list(set(stock_tickers + etf_tickers + ["SPY"]))

    log.info(f"Fetching full price history for {len(all_tickers)} tickers...")
    full_prices = fetch_prices_batch(all_tickers, as_of=lookahead_end, use_cache=True)

    fundamentals_map = fetch_info_batch(stock_tickers + etf_tickers, use_cache=True)
    headlines_map = fetch_headlines_batch(stock_tickers + etf_tickers)
    earnings_dates = fetch_earnings_batch(stock_tickers + etf_tickers)

    records: list[dict] = []

    for as_of in trading_days:
        log.info(f"  Backtesting {as_of}...")
        # Slice prices to as_of (no lookahead)
        prices_slice: dict[str, pd.DataFrame] = {}
        for t, df in full_prices.items():
            if df is None or df.empty:
                prices_slice[t] = pd.DataFrame()
            else:
                sliced = df[df.index.date <= as_of]
                prices_slice[t] = sliced if not sliced.empty else pd.DataFrame()

        spy_df = prices_slice.get("SPY", pd.DataFrame())

        screened_stocks = screen_tickers(stock_tickers, prices_slice)
        screened_etfs = screen_tickers(etf_tickers, prices_slice)

        sector_etf_20d: dict[str, float | None] = {}
        for etf in SECTOR_ETFS:
            df = prices_slice.get(etf)
            sector_etf_20d[etf] = compute_return(df, 20) if df is not None and not df.empty else None

        earnings_days_map = {
            t: days_to_earnings(t, as_of=as_of, earnings_date=d)
            for t, d in earnings_dates.items()
        }

        stock_scored = build_scores(
            screened_stocks,
            {t: prices_slice[t] for t in screened_stocks if t in prices_slice},
            spy_df,
            headlines_map,
            sector_etf_20d,
            fundamentals_map,
            earnings_days_map,
            as_of=as_of,
        )
        etf_scored = build_scores(
            screened_etfs,
            {t: prices_slice[t] for t in screened_etfs if t in prices_slice},
            spy_df,
            headlines_map,
            sector_etf_20d,
            fundamentals_map,
            earnings_days_map,
            as_of=as_of,
        )

        picks_df = top_picks(stock_scored, cfg.output.top_n_stocks)
        etf_picks_df = top_picks(etf_scored, cfg.output.top_n_etfs)

        for _, row in pd.concat([picks_df, etf_picks_df], ignore_index=True).iterrows():
            ticker = row["ticker"]
            full_df = full_prices.get(ticker, pd.DataFrame())
            rec = {
                "date": str(as_of),
                "ticker": ticker,
                "score": row["score"],
                "mom_5d": row.get("mom_5d"),
                "mom_20d": row.get("mom_20d"),
                "rs_spy": row.get("rs_spy"),
                "rsi_14": row.get("rsi_14"),
                "macd_cross": row.get("macd_cross"),
                "vol_surge": row.get("vol_surge"),
                "breakout_52w": row.get("breakout_52w"),
                "news_sentiment": row.get("news_sentiment"),
                "fwd_1d": _forward_return(full_df, as_of, 1),
                "fwd_5d": _forward_return(full_df, as_of, 5),
                "fwd_10d": _forward_return(full_df, as_of, 10),
            }
            records.append(rec)

    if not records:
        log.warning("No records generated")
        return

    df_bt = pd.DataFrame(records)

    # Summary stats
    def hit_rate(col: str) -> float:
        valid = df_bt[col].dropna()
        return float((valid > 0).mean() * 100) if len(valid) > 0 else float("nan")

    def mean_ret(col: str) -> float:
        return float(df_bt[col].dropna().mean())

    def sharpe(col: str) -> float:
        rets = df_bt[col].dropna() / 100
        if len(rets) < 2 or rets.std() == 0:
            return float("nan")
        return float(rets.mean() / rets.std() * np.sqrt(252))

    def max_dd(col: str) -> float:
        rets = df_bt[col].dropna() / 100
        cumulative = (1 + rets).cumprod()
        rolling_max = cumulative.cummax()
        dd = (cumulative - rolling_max) / rolling_max
        return float(dd.min() * 100)

    summary = {
        "date": "SUMMARY",
        "ticker": f"{len(records)} picks over {len(trading_days)} days",
        "score": None,
        "mom_5d": None,
        "mom_20d": None,
        "rs_spy": None,
        "rsi_14": None,
        "macd_cross": None,
        "vol_surge": None,
        "breakout_52w": None,
        "news_sentiment": None,
        "fwd_1d": mean_ret("fwd_1d"),
        "fwd_5d": mean_ret("fwd_5d"),
        "fwd_10d": mean_ret("fwd_10d"),
        "hit_rate_5d_%": hit_rate("fwd_5d"),
        "sharpe_5d": sharpe("fwd_5d"),
        "max_dd_5d_%": max_dd("fwd_5d"),
    }
    df_bt["hit_rate_5d_%"] = None
    df_bt["sharpe_5d"] = None
    df_bt["max_dd_5d_%"] = None

    reports_dir = cfg.reports_dir()
    csv_path = reports_dir / f"backtest_{start}_{end}.csv"
    df_bt.to_csv(csv_path, index=False)

    # Append summary row
    with open(csv_path, "a", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(summary.keys()))
        writer.writerow(summary)

    log.info(f"Backtest complete: {csv_path}")
    log.info(
        f"Summary — Mean 5d ret: {mean_ret('fwd_5d'):.2f}%, "
        f"Hit rate: {hit_rate('fwd_5d'):.1f}%, "
        f"Sharpe(5d): {sharpe('fwd_5d'):.2f}, "
        f"Max DD: {max_dd('fwd_5d'):.2f}%"
    )
    print(f"\nBacktest results saved to: {csv_path}")
