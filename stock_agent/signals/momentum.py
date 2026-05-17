from __future__ import annotations

import numpy as np
import pandas as pd

from stock_agent.utils.logging import get_logger

log = get_logger("signals.momentum")


def compute_return(df: pd.DataFrame, n: int) -> float | None:
    """n-day percentage return from df's last n+1 rows."""
    if df.empty or len(df) < n + 1:
        return None
    close = df["Close"]
    return float((close.iloc[-1] / close.iloc[-n - 1] - 1) * 100)


def percentile_rank(values: dict[str, float | None], ticker: str) -> float:
    """
    Percentile-rank ticker's value in the cross-sectional distribution (0–100).
    Tickers with None values are excluded from ranking and receive 50.
    """
    val = values.get(ticker)
    if val is None:
        return 50.0
    valid = [v for v in values.values() if v is not None]
    if not valid:
        return 50.0
    arr = np.array(valid, dtype=float)
    rank = float(np.sum(arr <= val)) / len(arr) * 100
    return round(rank, 2)


def compute_relative_strength(
    ticker_return: float | None,
    spy_return: float | None,
) -> float | None:
    """RS = ticker 20d return - SPY 20d return."""
    if ticker_return is None or spy_return is None:
        return None
    return ticker_return - spy_return


def build_momentum_signals(
    prices_map: dict[str, pd.DataFrame],
    spy_df: pd.DataFrame,
) -> dict[str, dict]:
    """
    For each ticker compute raw momentum values.
    Returns {ticker: {mom_5d_raw, mom_20d_raw, rs_spy_raw}}.
    """
    spy_20d = compute_return(spy_df, 20)

    raw: dict[str, dict] = {}
    for ticker, df in prices_map.items():
        raw[ticker] = {
            "mom_5d_raw": compute_return(df, 5),
            "mom_20d_raw": compute_return(df, 20),
            "rs_spy_raw": compute_relative_strength(compute_return(df, 20), spy_20d),
        }
    return raw


def rank_momentum_signals(raw: dict[str, dict]) -> dict[str, dict]:
    """Cross-sectionally percentile-rank all momentum signals → 0–100."""
    mom5 = {t: v["mom_5d_raw"] for t, v in raw.items()}
    mom20 = {t: v["mom_20d_raw"] for t, v in raw.items()}
    rs = {t: v["rs_spy_raw"] for t, v in raw.items()}

    ranked: dict[str, dict] = {}
    for ticker in raw:
        ranked[ticker] = {
            "mom_5d": percentile_rank(mom5, ticker),
            "mom_20d": percentile_rank(mom20, ticker),
            "rs_spy": percentile_rank(rs, ticker),
        }
    return ranked


def compute_sector_strength(
    sector_etf: str | None,
    sector_etf_returns: dict[str, float | None],
    all_sector_returns: dict[str, float | None],
) -> float:
    """Percentile-rank the parent sector ETF's 20d return among all sectors."""
    if sector_etf is None:
        return 50.0
    val = sector_etf_returns.get(sector_etf)
    return percentile_rank(all_sector_returns, sector_etf) if val is not None else 50.0
