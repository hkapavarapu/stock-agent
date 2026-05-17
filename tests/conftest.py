"""Shared fixtures for all tests."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest


@pytest.fixture
def synthetic_ohlcv() -> pd.DataFrame:
    """250 days of synthetic OHLCV data."""
    n = 250
    np.random.seed(42)
    dates = pd.date_range(end="2026-05-14", periods=n, freq="B")
    close = 100 * np.cumprod(1 + np.random.normal(0.0005, 0.015, n))
    high = close * (1 + np.abs(np.random.normal(0, 0.005, n)))
    low = close * (1 - np.abs(np.random.normal(0, 0.005, n)))
    open_ = close * (1 + np.random.normal(0, 0.003, n))
    volume = np.random.randint(1_000_000, 10_000_000, n).astype(float)
    df = pd.DataFrame(
        {"Open": open_, "High": high, "Low": low, "Close": close, "Volume": volume},
        index=dates,
    )
    return df


@pytest.fixture
def small_ohlcv() -> pd.DataFrame:
    """10-day minimal OHLCV — too short for most signals."""
    n = 10
    dates = pd.date_range(end="2026-05-14", periods=n, freq="B")
    close = np.linspace(100, 110, n)
    return pd.DataFrame(
        {
            "Open": close * 0.99,
            "High": close * 1.01,
            "Low": close * 0.98,
            "Close": close,
            "Volume": np.ones(n) * 1_000_000,
        },
        index=dates,
    )
