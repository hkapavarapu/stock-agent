from __future__ import annotations

import pickle
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

import pandas as pd

from stock_agent.config import cfg


def _cache_path(key: str, ext: str = "parquet") -> Path:
    safe = key.replace("/", "_").replace("^", "X").replace(" ", "_")
    return cfg.cache_dir() / f"{safe}.{ext}"


def save_df(key: str, df: pd.DataFrame) -> None:
    p = _cache_path(key)
    df.to_parquet(p, index=True)


def load_df(key: str) -> pd.DataFrame | None:
    p = _cache_path(key)
    if p.exists():
        return pd.read_parquet(p)
    return None


def save_pickle(key: str, obj: Any) -> None:
    p = _cache_path(key, ext="pkl")
    with open(p, "wb") as f:
        pickle.dump(obj, f)


def load_pickle(key: str, ttl_days: int = 7) -> Any | None:
    p = _cache_path(key, ext="pkl")
    if not p.exists():
        return None
    mtime = datetime.fromtimestamp(p.stat().st_mtime)
    if datetime.now() - mtime > timedelta(days=ttl_days):
        return None
    with open(p, "rb") as f:
        return pickle.load(f)


def cache_is_fresh(key: str, ext: str = "parquet", ttl_days: int = 1) -> bool:
    p = _cache_path(key, ext=ext)
    if not p.exists():
        return False
    mtime = datetime.fromtimestamp(p.stat().st_mtime)
    return datetime.now() - mtime < timedelta(days=ttl_days)
