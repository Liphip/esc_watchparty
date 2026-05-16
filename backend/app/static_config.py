import json
import os
from functools import lru_cache
from pathlib import Path

from pydantic import ValidationError

from .schemas import AppConfig


DEFAULT_CONFIG_PATH = Path(__file__).with_name("watchparty-config.json")


@lru_cache
def get_config() -> AppConfig:
    config_path = Path(os.getenv("WATCHPARTY_CONFIG_PATH", DEFAULT_CONFIG_PATH))
    try:
        raw_config = json.loads(config_path.read_text(encoding="utf-8"))
        return AppConfig.model_validate(raw_config)
    except FileNotFoundError as exc:
        raise RuntimeError(f"Config file not found: {config_path}") from exc
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"Config file is not valid JSON: {config_path}") from exc
    except ValidationError as exc:
        raise RuntimeError(f"Config file does not match the expected shape: {config_path}") from exc
