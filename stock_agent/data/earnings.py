from __future__ import annotations

from datetime import date, timedelta

import pandas as pd
import yfinance as yf

from stock_agent.utils.logging import get_logger

log = get_logger("data.earnings")


def fetch_next_earnings(ticker: str, days_ahead: int = 14) -> date | None:
    """Return the next earnings date within days_ahead, or None."""
    try:
        t = yf.Ticker(ticker)
        cal = t.calendar
        if cal is None or cal.empty:
            return None
        # calendar may be a DataFrame with 'Earnings Date' column or index
        if isinstance(cal, pd.DataFrame):
            if "Earnings Date" in cal.columns:
                dates = pd.to_datetime(cal["Earnings Date"]).dropna()
            else:
                dates = pd.to_datetime(cal.iloc[0]).dropna()
        else:
            return None

        today = date.today()
        cutoff = today + timedelta(days=days_ahead)
        for d in sorted(dates):
            d_date = d.date() if hasattr(d, "date") else d
            if today <= d_date <= cutoff:
                return d_date
        return None
    except Exception as e:
        log.debug(f"Earnings fetch failed for {ticker}: {e}")
        return None


def fetch_earnings_batch(tickers: list[str], days_ahead: int = 14) -> dict[str, date | None]:
    return {t: fetch_next_earnings(t, days_ahead) for t in tickers}


def days_to_earnings(ticker: str, as_of: date | None = None, earnings_date: date | None = None) -> int | None:
    """Return calendar days until next earnings from as_of, or None."""
    if as_of is None:
        as_of = date.today()
    if earnings_date is None:
        earnings_date = fetch_next_earnings(ticker)
    if earnings_date is None:
        return None
    return (earnings_date - as_of).days
