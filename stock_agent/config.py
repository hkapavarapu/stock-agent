from __future__ import annotations

import os
from pathlib import Path
from typing import Any

import yaml
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT = Path(__file__).parent.parent
_CONFIG_YAML = _ROOT / "config.yaml"


def _load_yaml() -> dict[str, Any]:
    if _CONFIG_YAML.exists():
        with open(_CONFIG_YAML) as f:
            return yaml.safe_load(f) or {}
    return {}


_yaml = _load_yaml()


class RunConfig:
    timezone: str = _yaml.get("run", {}).get("timezone", "America/New_York")
    run_time: str = _yaml.get("run", {}).get("run_time", "07:30")
    skip_holidays: bool = _yaml.get("run", {}).get("skip_holidays", True)


class UniverseConfig:
    include_sp500: bool = _yaml.get("universe", {}).get("include_sp500", True)
    include_nasdaq100: bool = _yaml.get("universe", {}).get("include_nasdaq100", True)
    include_russell1000: bool = _yaml.get("universe", {}).get("include_russell1000", False)
    min_price: float = _yaml.get("universe", {}).get("min_price", 5.0)
    min_avg_dollar_volume: float = _yaml.get("universe", {}).get("min_avg_dollar_volume", 20_000_000)


class WeightsConfig:
    mom_5d: float = _yaml.get("weights", {}).get("mom_5d", 0.18)
    mom_20d: float = _yaml.get("weights", {}).get("mom_20d", 0.12)
    rs_spy: float = _yaml.get("weights", {}).get("rs_spy", 0.15)
    rsi_14: float = _yaml.get("weights", {}).get("rsi_14", 0.10)
    macd_cross: float = _yaml.get("weights", {}).get("macd_cross", 0.10)
    vol_surge: float = _yaml.get("weights", {}).get("vol_surge", 0.08)
    breakout_52w: float = _yaml.get("weights", {}).get("breakout_52w", 0.08)
    news_sentiment: float = _yaml.get("weights", {}).get("news_sentiment", 0.07)
    earnings_flag: float = _yaml.get("weights", {}).get("earnings_flag", 0.05)
    sector_strength: float = _yaml.get("weights", {}).get("sector_strength", 0.07)


class RiskConfig:
    atr_period: int = _yaml.get("risk", {}).get("atr_period", 14)
    stop_multiplier: float = _yaml.get("risk", {}).get("stop_multiplier", 1.5)
    target_multiplier: float = _yaml.get("risk", {}).get("target_multiplier", 2.5)
    entry_atr_half: float = _yaml.get("risk", {}).get("entry_atr_half", 0.5)
    portfolio_risk_per_trade: float = _yaml.get("risk", {}).get("portfolio_risk_per_trade", 0.01)


class OutputConfig:
    reports_dir: Path = Path(_yaml.get("output", {}).get("reports_dir", "./reports"))
    data_dir: Path = Path(_yaml.get("output", {}).get("data_dir", "./data"))
    logs_dir: Path = Path(_yaml.get("output", {}).get("logs_dir", "./logs"))
    top_n_stocks: int = _yaml.get("output", {}).get("top_n_stocks", 5)
    top_n_etfs: int = _yaml.get("output", {}).get("top_n_etfs", 3)
    watchlist_n: int = _yaml.get("output", {}).get("watchlist_n", 10)


class CacheConfig:
    universe_ttl_days: int = _yaml.get("cache", {}).get("universe_ttl_days", 7)
    fundamentals_ttl_days: int = _yaml.get("cache", {}).get("fundamentals_ttl_days", 7)
    prices_lookback_days: int = _yaml.get("cache", {}).get("prices_lookback_days", 365)


class Config:
    """Central config object. Reads config.yaml; env vars prefixed STOCK_AGENT__ override."""

    run = RunConfig()
    universe = UniverseConfig()
    weights = WeightsConfig()
    risk = RiskConfig()
    output = OutputConfig()
    cache = CacheConfig()
    etf_list: list[str] = _yaml.get("etfs", [])

    # Optional API keys from environment
    polygon_api_key: str | None = os.getenv("POLYGON_API_KEY") or None
    alpha_vantage_api_key: str | None = os.getenv("ALPHA_VANTAGE_API_KEY") or None
    finnhub_api_key: str | None = os.getenv("FINNHUB_API_KEY") or None
    tiingo_api_key: str | None = os.getenv("TIINGO_API_KEY") or None

    root_dir: Path = _ROOT

    def reports_dir(self) -> Path:
        d = self.root_dir / self.output.reports_dir
        d.mkdir(parents=True, exist_ok=True)
        return d

    def data_raw_dir(self, date_str: str) -> Path:
        d = self.root_dir / self.output.data_dir / "raw" / date_str
        d.mkdir(parents=True, exist_ok=True)
        return d

    def cache_dir(self) -> Path:
        d = self.root_dir / self.output.data_dir / "cache"
        d.mkdir(parents=True, exist_ok=True)
        return d

    def logs_dir_path(self) -> Path:
        d = self.root_dir / self.output.logs_dir
        d.mkdir(parents=True, exist_ok=True)
        return d


cfg = Config()
