from __future__ import annotations

import pandas as pd

from stock_agent.utils.logging import get_logger

log = get_logger("signals.breakout")


def compute_breakout_52w(df: pd.DataFrame) -> float:
    """
    Score based on proximity to 52-week high.
    Within 5%  → 90
    Within 10% → 70
    Else       → 40
    """
    if df.empty or len(df) < 20:
        return 40.0
    high_52w = float(df["High"].tail(252).max())
    last_close = float(df["Close"].iloc[-1])
    if high_52w <= 0:
        return 40.0
    pct_from_high = (high_52w - last_close) / high_52w
    if pct_from_high <= 0.05:
        return 90.0
    if pct_from_high <= 0.10:
        return 70.0
    return 40.0


def gap_down_check(df: pd.DataFrame, threshold: float = 0.07, lookback: int = 3) -> bool:
    """
    Return True if the ticker gapped down more than threshold in any of the last lookback days.
    Gap = (Open - prev_Close) / prev_Close.
    """
    if df.empty or len(df) < lookback + 2:
        return False
    recent = df.tail(lookback + 1)
    for i in range(1, len(recent)):
        prev_close = float(recent["Close"].iloc[i - 1])
        open_price = float(recent["Open"].iloc[i])
        if prev_close > 0 and (prev_close - open_price) / prev_close >= threshold:
            return True
    return False
