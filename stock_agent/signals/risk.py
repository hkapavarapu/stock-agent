from __future__ import annotations

import numpy as np
import pandas as pd

try:
    import pandas_ta as ta
    _HAS_TA = True
except ImportError:
    _HAS_TA = False

from stock_agent.utils.logging import get_logger

log = get_logger("signals.risk")


def compute_atr(df: pd.DataFrame, period: int = 14) -> float | None:
    """Average True Range (absolute $)."""
    if df.empty or len(df) < period + 5:
        return None
    if _HAS_TA:
        atr_s = ta.atr(df["High"], df["Low"], df["Close"], length=period)
    else:
        high = df["High"]
        low = df["Low"]
        close = df["Close"]
        prev_close = close.shift(1)
        tr = pd.concat([
            high - low,
            (high - prev_close).abs(),
            (low - prev_close).abs(),
        ], axis=1).max(axis=1)
        atr_s = tr.rolling(period).mean()

    if atr_s is None or atr_s.empty:
        return None
    val = atr_s.dropna()
    return float(val.iloc[-1]) if not val.empty else None


def compute_atr_pct(df: pd.DataFrame, period: int = 14) -> float | None:
    """ATR as % of last close — risk input, not scored."""
    atr = compute_atr(df, period)
    if atr is None or df.empty:
        return None
    last_close = float(df["Close"].iloc[-1])
    if last_close <= 0:
        return None
    return atr / last_close


def compute_realized_vol(df: pd.DataFrame, period: int = 20) -> float | None:
    """Annualized realized volatility from log returns."""
    if df.empty or len(df) < period + 2:
        return None
    log_returns = np.log(df["Close"] / df["Close"].shift(1)).dropna()
    if len(log_returns) < period:
        return None
    std = float(log_returns.tail(period).std())
    return std * np.sqrt(252)  # annualized
