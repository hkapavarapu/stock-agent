from __future__ import annotations

from datetime import date, timedelta
from pathlib import Path

import pandas as pd
import yfinance as yf

from stock_agent.config import cfg
from stock_agent.utils.cache import load_df, save_df
from stock_agent.utils.logging import get_logger

log = get_logger("data.prices")


def _cache_key(ticker: str, as_of: date) -> str:
    return f"prices_{ticker}_{as_of}"


def fetch_prices(
    ticker: str,
    as_of: date | None = None,
    lookback_days: int | None = None,
    use_cache: bool = True,
) -> pd.DataFrame:
    """
    Fetch daily OHLCV for ticker going back lookback_days from as_of.
    Returns DataFrame with DatetimeIndex and columns [Open, High, Low, Close, Volume].
    """
    if as_of is None:
        as_of = date.today()
    if lookback_days is None:
        lookback_days = cfg.cache.prices_lookback_days

    key = _cache_key(ticker, as_of)
    if use_cache:
        cached = load_df(key)
        if cached is not None and not cached.empty:
            return cached

    start = as_of - timedelta(days=lookback_days + 30)  # buffer for weekends/holidays
    end = as_of

    try:
        df = yf.download(
            ticker,
            start=str(start),
            end=str(end + timedelta(days=1)),
            auto_adjust=True,
            progress=False,
            threads=False,
        )
        if df.empty:
            log.warning(f"No price data for {ticker}")
            return pd.DataFrame()

        # Flatten multi-level columns if present
        if isinstance(df.columns, pd.MultiIndex):
            df.columns = df.columns.get_level_values(0)

        df = df[["Open", "High", "Low", "Close", "Volume"]].copy()
        df.index = pd.to_datetime(df.index)
        # Trim to as_of
        df = df[df.index.date <= as_of]

        if use_cache:
            save_df(key, df)
        return df
    except Exception as e:
        log.warning(f"Price fetch failed for {ticker}: {e}")
        return pd.DataFrame()


def fetch_prices_batch(
    tickers: list[str],
    as_of: date | None = None,
    lookback_days: int | None = None,
    use_cache: bool = True,
) -> dict[str, pd.DataFrame]:
    """Fetch prices for multiple tickers, returning {ticker: df}."""
    if as_of is None:
        as_of = date.today()
    if lookback_days is None:
        lookback_days = cfg.cache.prices_lookback_days

    # Check which are already cached
    result: dict[str, pd.DataFrame] = {}
    to_fetch: list[str] = []
    for t in tickers:
        if use_cache:
            cached = load_df(_cache_key(t, as_of))
            if cached is not None and not cached.empty:
                result[t] = cached
                continue
        to_fetch.append(t)

    if not to_fetch:
        return result

    log.info(f"Downloading prices for {len(to_fetch)} tickers (batch)")
    start = as_of - timedelta(days=lookback_days + 30)

    try:
        raw = yf.download(
            to_fetch,
            start=str(start),
            end=str(as_of + timedelta(days=1)),
            auto_adjust=True,
            progress=False,
            group_by="ticker",
            threads=True,
        )

        for ticker in to_fetch:
            try:
                if len(to_fetch) == 1:
                    df = raw.copy()
                    if isinstance(df.columns, pd.MultiIndex):
                        df.columns = df.columns.get_level_values(0)
                else:
                    df = raw[ticker].copy() if ticker in raw.columns.get_level_values(0) else pd.DataFrame()

                if df.empty:
                    result[ticker] = pd.DataFrame()
                    continue

                df = df[["Open", "High", "Low", "Close", "Volume"]].dropna(how="all")
                df.index = pd.to_datetime(df.index)
                df = df[df.index.date <= as_of]

                if use_cache and not df.empty:
                    save_df(_cache_key(ticker, as_of), df)
                result[ticker] = df
            except Exception as e:
                log.warning(f"Parse error for {ticker}: {e}")
                result[ticker] = pd.DataFrame()
    except Exception as e:
        log.warning(f"Batch download failed: {e}, falling back to individual")
        for ticker in to_fetch:
            result[ticker] = fetch_prices(ticker, as_of, lookback_days, use_cache)

    return result


def save_raw_snapshot(ticker: str, df: pd.DataFrame, raw_dir: Path) -> None:
    if df.empty:
        return
    p = raw_dir / f"{ticker}.parquet"
    df.to_parquet(p, index=True)
