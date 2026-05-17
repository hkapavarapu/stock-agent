from __future__ import annotations

import pandas as pd

from stock_agent.config import cfg
from stock_agent.utils.logging import get_logger

log = get_logger("screen")


def _is_valid_ticker(ticker: str) -> bool:
    """Exclude obvious OTC / foreign-listed symbols."""
    # Keep BRK-B style (class shares), drop anything with / or more than one dot
    if "/" in ticker:
        return False
    if ticker.count(".") > 1:
        return False
    return True


def screen_tickers(
    tickers: list[str],
    prices_map: dict[str, pd.DataFrame],
    min_price: float | None = None,
    min_adv: float | None = None,
) -> list[str]:
    """
    Filter tickers by:
    - Last close >= min_price (default from config)
    - 20-day avg dollar volume >= min_adv (default from config)
    - Valid ticker format (no OTC patterns)

    prices_map: {ticker -> OHLCV DataFrame with columns [Open, High, Low, Close, Volume]}
    """
    min_price = min_price if min_price is not None else cfg.universe.min_price
    min_adv = min_adv if min_adv is not None else cfg.universe.min_avg_dollar_volume

    passed: list[str] = []
    for ticker in tickers:
        if not _is_valid_ticker(ticker):
            continue
        df = prices_map.get(ticker)
        if df is None or df.empty or len(df) < 20:
            continue
        last_close = float(df["Close"].iloc[-1])
        if last_close < min_price:
            continue
        avg_dv = float((df["Close"] * df["Volume"]).tail(20).mean())
        if avg_dv < min_adv:
            continue
        passed.append(ticker)

    log.info(f"Screened {len(tickers)} → {len(passed)} tickers pass filters")
    return passed
