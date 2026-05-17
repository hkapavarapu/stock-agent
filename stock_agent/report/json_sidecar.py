from __future__ import annotations

import json
from datetime import date
from pathlib import Path
from typing import Any

import pandas as pd

from stock_agent.utils.logging import get_logger

log = get_logger("report.json")


def _row_to_dict(row: pd.Series) -> dict[str, Any]:
    out = {}
    for k, v in row.items():
        if v is None or (isinstance(v, float) and v != v):  # NaN check
            out[k] = None
        elif isinstance(v, (int, float, str, bool)):
            out[k] = v
        else:
            out[k] = str(v)
    return out


def render_json(
    date_str: str,
    macro: dict,
    stock_picks_df: pd.DataFrame,
    etf_picks_df: pd.DataFrame,
    watchlist_df: pd.DataFrame,
    earnings_days_map: dict[str, int | None],
) -> dict:
    payload = {
        "date": date_str,
        "generated_at": date.today().isoformat(),
        "regime": macro.get("regime"),
        "macro": {
            "vix": macro.get("vix_last"),
            "spy_5d": macro.get("spy_5d"),
            "qqq_5d": macro.get("qqq_5d"),
            "tlt_5d": macro.get("tlt_5d"),
            "uup_5d": macro.get("uup_5d"),
            "sector_5d": macro.get("sector_5d", {}),
        },
        "stock_picks": [_row_to_dict(row) for _, row in stock_picks_df.iterrows()],
        "etf_picks": [_row_to_dict(row) for _, row in etf_picks_df.iterrows()],
        "watchlist": [_row_to_dict(row) for _, row in watchlist_df.iterrows()],
        "earnings": {t: str(d) if d else None for t, d in earnings_days_map.items()},
    }
    return payload


def write_json(payload: dict, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, default=str)
    log.info(f"JSON sidecar written: {path}")
