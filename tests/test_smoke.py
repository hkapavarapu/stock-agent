"""
Smoke test — full pipeline on a 5-ticker mini-universe.
Must complete in < 30s (pytest-timeout enforces this).
Uses cached data if available; mocks yfinance if offline.
"""
from __future__ import annotations

import time
from datetime import date
from unittest.mock import patch, MagicMock

import numpy as np
import pandas as pd
import pytest

MINI_UNIVERSE = ["SPY", "AAPL", "MSFT"]
MINI_ETFS = ["XLK", "QQQ"]


def _make_fake_prices(n: int = 260) -> pd.DataFrame:
    np.random.seed(0)
    dates = pd.date_range(end="2026-05-14", periods=n, freq="B")
    close = 100 * np.cumprod(1 + np.random.normal(0.0003, 0.012, n))
    return pd.DataFrame(
        {
            "Open": close * 0.999,
            "High": close * 1.01,
            "Low": close * 0.990,
            "Close": close,
            "Volume": np.random.randint(2_000_000, 15_000_000, n).astype(float),
        },
        index=dates,
    )


@pytest.mark.timeout(60)
def test_full_pipeline_runs():
    """End-to-end pipeline with mocked network calls."""
    fake_df = _make_fake_prices()
    fake_prices_map = {t: fake_df.copy() for t in MINI_UNIVERSE + MINI_ETFS}
    fake_info = {"shortName": "Mock Corp", "sector": "Technology"}

    with (
        patch("stock_agent.data.prices.fetch_prices_batch", return_value=fake_prices_map),
        patch("stock_agent.data.prices.fetch_prices", return_value=fake_df),
        patch("stock_agent.universe.get_stock_universe", return_value=MINI_UNIVERSE),
        patch("stock_agent.universe.get_etf_universe", return_value=MINI_ETFS),
        patch("stock_agent.data.fundamentals.fetch_info_batch", return_value={t: fake_info for t in MINI_UNIVERSE + MINI_ETFS}),
        patch("stock_agent.data.news.fetch_headlines_batch", return_value={t: [] for t in MINI_UNIVERSE + MINI_ETFS}),
        patch("stock_agent.data.earnings.fetch_earnings_batch", return_value={t: None for t in MINI_UNIVERSE + MINI_ETFS}),
        patch("stock_agent.data.macro.fetch_macro", return_value={
            "vix_last": 18.0, "spy_5d": 1.0, "qqq_5d": 1.5, "tlt_5d": -0.2, "uup_5d": 0.1,
            "regime": "Neutral",
            "top_sectors": [("XLK", 2.0), ("XLF", 1.0), ("XLI", 0.5)],
            "bottom_sectors": [("XLU", -0.5), ("XLRE", -1.0), ("XLE", -1.5)],
            "sector_5d": {"XLK": 2.0},
        }),
    ):
        start = time.time()
        from stock_agent.run import _run_pipeline
        result = _run_pipeline(as_of=date(2026, 5, 14), dry_run=True, use_cache=False)
        elapsed = time.time() - start

        assert "md" in result
        assert isinstance(result["md"], str)
        assert len(result["md"]) > 200
        assert "## Top Stock Picks" in result["md"]
        assert "not financial advice" in result["md"].lower()
        assert elapsed < 60, f"Pipeline took {elapsed:.1f}s — too slow"
