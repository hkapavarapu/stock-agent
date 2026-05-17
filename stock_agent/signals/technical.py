from __future__ import annotations

from datetime import date

import numpy as np
import pandas as pd

try:
    import pandas_ta as ta
    _HAS_TA = True
except ImportError:
    _HAS_TA = False

from stock_agent.utils.logging import get_logger

log = get_logger("signals.technical")


def _rsi_manual(close: pd.Series, period: int = 14) -> pd.Series:
    delta = close.diff()
    gain = delta.clip(lower=0).rolling(period).mean()
    loss = (-delta.clip(upper=0)).rolling(period).mean()
    rs = gain / loss.replace(0, np.nan)
    return 100 - (100 / (1 + rs))


def compute_rsi(df: pd.DataFrame, period: int = 14) -> float | None:
    """Return latest RSI value (0–100)."""
    if df.empty or len(df) < period + 5:
        return None
    close = df["Close"]
    if _HAS_TA:
        rsi = ta.rsi(close, length=period)
    else:
        rsi = _rsi_manual(close, period)
    val = rsi.dropna()
    if val.empty:
        return None
    return float(val.iloc[-1])


def score_rsi(rsi: float | None) -> float:
    """Map RSI value to 0–100 score. Sweet spot 50–70 → 100."""
    if rsi is None:
        return 50.0
    if rsi < 30 or rsi > 80:
        return 20.0
    if 50 <= rsi <= 70:
        return 100.0
    if rsi < 50:
        # 30→20, 50→100: linear
        return 20.0 + (rsi - 30) / 20 * 80
    # 70→100, 80→20: linear
    return 100.0 - (rsi - 70) / 10 * 80


def compute_macd_score(df: pd.DataFrame) -> float:
    """
    100 if MACD crossed above signal in last 3 days,
    50 if MACD > signal,
    20 otherwise.
    """
    if df.empty or len(df) < 35:
        return 50.0
    close = df["Close"]
    if _HAS_TA:
        macd_df = ta.macd(close)
        if macd_df is None or macd_df.empty:
            return 50.0
        macd_col = [c for c in macd_df.columns if "MACD_12" in c and "MACDh" not in c and "MACDs" not in c]
        sig_col = [c for c in macd_df.columns if "MACDs" in c]
        if not macd_col or not sig_col:
            return 50.0
        macd_line = macd_df[macd_col[0]]
        signal_line = macd_df[sig_col[0]]
    else:
        ema12 = close.ewm(span=12, adjust=False).mean()
        ema26 = close.ewm(span=26, adjust=False).mean()
        macd_line = ema12 - ema26
        signal_line = macd_line.ewm(span=9, adjust=False).mean()

    recent = min(3, len(macd_line) - 1)
    macd_now = macd_line.iloc[-1]
    sig_now = signal_line.iloc[-1]

    # Check for crossover in last 3 bars
    for i in range(1, recent + 1):
        if len(macd_line) > i and len(signal_line) > i:
            prev_macd = macd_line.iloc[-i - 1]
            prev_sig = signal_line.iloc[-i - 1]
            if prev_macd <= prev_sig and macd_now > sig_now:
                return 100.0

    if macd_now > sig_now:
        return 50.0
    return 20.0


def compute_earnings_flag(
    days_to_earnings: int | None,
    had_positive_surprise: bool = False,
) -> float:
    """
    0 if earnings within next 5 trading days (binary risk veto territory).
    50 neutral otherwise.
    +20 if positive earnings surprise last quarter.
    """
    if days_to_earnings is not None and 0 <= days_to_earnings <= 5:
        return 0.0
    base = 50.0
    if had_positive_surprise:
        base += 20.0
    return min(base, 100.0)
