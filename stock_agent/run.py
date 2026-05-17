"""
CLI entrypoint for the Stock Agent.

Usage:
    python -m stock_agent.run                         # today
    python -m stock_agent.run --date 2026-05-12
    python -m stock_agent.run --dry-run
    python -m stock_agent.run --backtest --start 2026-01-01 --end 2026-04-30
"""
from __future__ import annotations

import sys
from datetime import date, datetime
from pathlib import Path
from typing import Optional

import typer

app = typer.Typer(help="Stock Agent — autonomous daily market analytics")


def _run_pipeline(
    as_of: date,
    dry_run: bool = False,
    use_cache: bool = True,
) -> dict:
    """Run the full analytics pipeline for as_of date. Returns context dict."""
    from stock_agent.config import cfg
    from stock_agent.data.earnings import fetch_earnings_batch, days_to_earnings
    from stock_agent.data.fundamentals import fetch_info_batch
    from stock_agent.data.macro import fetch_macro, SECTOR_ETFS
    from stock_agent.data.news import fetch_headlines_batch
    from stock_agent.data.prices import fetch_prices, fetch_prices_batch, save_raw_snapshot
    from stock_agent.report.json_sidecar import render_json, write_json
    from stock_agent.report.markdown import render_markdown
    from stock_agent.scoring import build_scores, top_picks
    from stock_agent.screen import screen_tickers
    from stock_agent.signals.momentum import compute_return
    from stock_agent.universe import get_etf_universe, get_stock_universe
    from stock_agent.utils.logging import get_logger, setup_logging

    setup_logging(cfg.logs_dir_path())
    log = get_logger("run")
    log.info(f"=== Stock Agent run for {as_of} ===")

    date_str = str(as_of)
    raw_dir = cfg.data_raw_dir(date_str)

    # --- Universe ---
    log.info("Building universe...")
    stock_tickers = get_stock_universe()
    etf_tickers = get_etf_universe()
    all_tickers = list(set(stock_tickers + etf_tickers))

    # --- Prices ---
    log.info(f"Fetching prices for {len(all_tickers)} tickers...")
    prices_map = fetch_prices_batch(all_tickers, as_of=as_of, use_cache=use_cache)

    # SPY for relative strength baseline
    spy_df = prices_map.get("SPY")
    if spy_df is None or spy_df.empty:
        spy_df = fetch_prices("SPY", as_of=as_of, use_cache=use_cache)

    # --- Screen ---
    log.info("Screening universe...")
    screened_stocks = screen_tickers(stock_tickers, prices_map)
    screened_etfs = screen_tickers(etf_tickers, prices_map)
    log.info(f"Screened: {len(screened_stocks)} stocks, {len(screened_etfs)} ETFs")

    # --- Sector ETF 20d returns ---
    sector_etf_20d: dict[str, float | None] = {}
    for etf in SECTOR_ETFS:
        df = prices_map.get(etf)
        sector_etf_20d[etf] = compute_return(df, 20) if df is not None and not df.empty else None

    # --- Fundamentals ---
    log.info("Fetching fundamentals...")
    fundamentals_map = fetch_info_batch(screened_stocks + screened_etfs, use_cache=use_cache)

    # --- News ---
    log.info("Fetching news headlines...")
    headlines_map = fetch_headlines_batch(screened_stocks + screened_etfs)

    # --- Earnings ---
    log.info("Fetching earnings dates...")
    earnings_dates = fetch_earnings_batch(screened_stocks + screened_etfs)
    earnings_days_map = {
        t: days_to_earnings(t, as_of=as_of, earnings_date=d)
        for t, d in earnings_dates.items()
    }

    # --- Macro ---
    log.info("Fetching macro data...")
    macro = fetch_macro(as_of=as_of)

    # --- Score stocks ---
    log.info("Scoring stocks...")
    stock_scored = build_scores(
        screened_stocks,
        {t: prices_map[t] for t in screened_stocks if t in prices_map},
        spy_df,
        headlines_map,
        sector_etf_20d,
        fundamentals_map,
        earnings_days_map,
        as_of=as_of,
    )

    # --- Score ETFs ---
    log.info("Scoring ETFs...")
    etf_scored = build_scores(
        screened_etfs,
        {t: prices_map[t] for t in screened_etfs if t in prices_map},
        spy_df,
        headlines_map,
        sector_etf_20d,
        fundamentals_map,
        earnings_days_map,
        as_of=as_of,
    )

    # --- Top picks ---
    n_stocks = cfg.output.top_n_stocks
    n_etfs = cfg.output.top_n_etfs
    n_watch = cfg.output.watchlist_n

    stock_picks_df = top_picks(stock_scored, n_stocks)
    etf_picks_df = top_picks(etf_scored, n_etfs)

    pick_tickers = set(stock_picks_df["ticker"].tolist() + etf_picks_df["ticker"].tolist())
    watchlist_df = stock_scored[~stock_scored["ticker"].isin(pick_tickers)].head(n_watch)

    vetoed = (
        stock_scored[stock_scored["vetoed"]]["ticker"].tolist()
        + etf_scored[etf_scored["vetoed"]]["ticker"].tolist()
    )

    # --- Render ---
    md = render_markdown(
        date_str=date_str,
        macro=macro,
        stock_picks_df=stock_picks_df,
        etf_picks_df=etf_picks_df,
        watchlist_df=watchlist_df,
        fundamentals_map=fundamentals_map,
        earnings_days_map=earnings_days_map,
        vetoed_tickers=vetoed,
    )

    json_payload = render_json(
        date_str=date_str,
        macro=macro,
        stock_picks_df=stock_picks_df,
        etf_picks_df=etf_picks_df,
        watchlist_df=watchlist_df,
        earnings_days_map=earnings_days_map,
    )

    if dry_run:
        typer.echo(md)
        log.info("Dry-run complete — no files written")
        return {"md": md, "json": json_payload}

    # --- Write outputs ---
    reports_dir = cfg.reports_dir()
    md_path = reports_dir / f"{date_str}.md"
    json_path = reports_dir / f"{date_str}.json"

    md_path.write_text(md, encoding="utf-8")
    log.info(f"Report written: {md_path}")

    write_json(json_payload, json_path)

    # --- Save raw snapshot ---
    if not dry_run:
        for ticker, df in prices_map.items():
            if not df.empty:
                save_raw_snapshot(ticker, df, raw_dir)
        log.info(f"Raw snapshots saved to {raw_dir}")

    log.info(f"=== Done: {md_path} ===")
    return {"md": md, "json": json_payload, "md_path": str(md_path), "json_path": str(json_path)}


@app.command()
def main(
    date_arg: Optional[str] = typer.Option(None, "--date", help="Run for this date (YYYY-MM-DD). Defaults to today."),
    dry_run: bool = typer.Option(False, "--dry-run", help="Print report to stdout; do not write files."),
    no_cache: bool = typer.Option(False, "--no-cache", help="Bypass all caches."),
    backtest: bool = typer.Option(False, "--backtest", help="Run backtest mode."),
    start: Optional[str] = typer.Option(None, "--start", help="Backtest start date (YYYY-MM-DD)."),
    end: Optional[str] = typer.Option(None, "--end", help="Backtest end date (YYYY-MM-DD)."),
) -> None:
    if backtest:
        if not start or not end:
            typer.echo("--backtest requires --start and --end", err=True)
            raise typer.Exit(1)
        from stock_agent.backtest import run_backtest
        run_backtest(
            start=date.fromisoformat(start),
            end=date.fromisoformat(end),
        )
        return

    as_of = date.fromisoformat(date_arg) if date_arg else date.today()
    _run_pipeline(as_of=as_of, dry_run=dry_run, use_cache=not no_cache)


if __name__ == "__main__":
    app()
