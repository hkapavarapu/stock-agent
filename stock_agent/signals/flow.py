from __future__ import annotations

import pandas as pd

from stock_agent.utils.logging import get_logger

log = get_logger("signals.flow")


def compute_volume_surge(df: pd.DataFrame) -> float:
    """
    Today's volume / 20-day avg volume.
    >2x → 100, 1–2x → 60, <1x → 30
    """
    if df.empty or len(df) < 21:
        return 30.0
    avg_vol = float(df["Volume"].iloc[-21:-1].mean())
    if avg_vol <= 0:
        return 30.0
    today_vol = float(df["Volume"].iloc[-1])
    ratio = today_vol / avg_vol
    if ratio >= 2.0:
        return 100.0
    if ratio >= 1.0:
        # linear 1x→60, 2x→100
        return 60.0 + (ratio - 1.0) * 40.0
    return 30.0
