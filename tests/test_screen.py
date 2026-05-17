"""Tests for the screener — price and volume filters."""
from __future__ import annotations

import numpy as np
import pandas as pd
import pytest

from stock_agent.screen import screen_tickers, _is_valid_ticker


class TestValidTicker:
    def test_valid_tickers(self):
        assert _is_valid_ticker("AAPL")
        assert _is_valid_ticker("BRK-B")
        assert _is_valid_ticker("SPY")
        assert _is_valid_ticker("XLK")

    def test_invalid_tickers(self):
        assert not _is_valid_ticker("A/B")
        assert not _is_valid_ticker("A.B.C")


class TestScreenTickers:
    def _make_df(self, close: float, volume: float, n: int = 30) -> pd.DataFrame:
        dates = pd.date_range(end="2026-05-14", periods=n, freq="B")
        return pd.DataFrame(
            {
                "Open": np.ones(n) * close,
                "High": np.ones(n) * close * 1.01,
                "Low": np.ones(n) * close * 0.99,
                "Close": np.ones(n) * close,
                "Volume": np.ones(n) * volume,
            },
            index=dates,
        )

    def test_passes_with_valid_price_and_volume(self):
        prices_map = {"AAPL": self._make_df(close=150.0, volume=5_000_000)}
        result = screen_tickers(["AAPL"], prices_map, min_price=5.0, min_adv=20_000_000)
        assert "AAPL" in result

    def test_filters_low_price(self):
        prices_map = {"JUNK": self._make_df(close=3.0, volume=5_000_000)}
        result = screen_tickers(["JUNK"], prices_map, min_price=5.0, min_adv=20_000_000)
        assert "JUNK" not in result

    def test_filters_low_volume(self):
        # close=100, volume=100_000 → ADV = 100*100_000 = $10M < $20M
        prices_map = {"TINY": self._make_df(close=100.0, volume=100_000)}
        result = screen_tickers(["TINY"], prices_map, min_price=5.0, min_adv=20_000_000)
        assert "TINY" not in result

    def test_excludes_missing_data(self):
        result = screen_tickers(["MISSING"], {}, min_price=5.0, min_adv=20_000_000)
        assert "MISSING" not in result

    def test_excludes_too_short_series(self):
        df = self._make_df(close=100.0, volume=5_000_000, n=5)
        result = screen_tickers(["SHORT"], {"SHORT": df}, min_price=5.0, min_adv=20_000_000)
        assert "SHORT" not in result
