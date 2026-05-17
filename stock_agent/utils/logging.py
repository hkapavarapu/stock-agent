from __future__ import annotations

import sys
from pathlib import Path

from loguru import logger as _logger

_configured = False


def setup_logging(logs_dir: Path | None = None) -> None:
    global _configured
    if _configured:
        return
    _logger.remove()
    _logger.add(sys.stderr, level="INFO", format="<green>{time:HH:mm:ss}</green> | <level>{level: <8}</level> | {message}")
    if logs_dir:
        logs_dir.mkdir(parents=True, exist_ok=True)
        _logger.add(
            logs_dir / "stock_agent_{time:YYYY-MM-DD}.log",
            level="DEBUG",
            rotation="1 day",
            retention="30 days",
            serialize=True,
        )
    _configured = True


def get_logger(name: str = "stock_agent"):
    return _logger.bind(module=name)
