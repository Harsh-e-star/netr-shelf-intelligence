"""Centralized environment-driven configuration."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent


@dataclass(frozen=True)
class Settings:
    quickshelf_base_url: str
    database_path: Path
    llm_provider: str
    llm_api_key: str
    llm_model: str
    cors_origins: list[str]
    log_level: str


def _load_dotenv() -> None:
    env_path = ROOT_DIR / ".env"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "=" not in s:
            continue
        k, v = s.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def get_settings() -> Settings:
    _load_dotenv()
    db_env = os.environ.get("DATABASE_PATH") or os.environ.get("QUICKSHELF_DB_PATH")
    db_path = Path(db_env) if db_env else (ROOT_DIR / "data" / "quickshelf.db")

    provider = os.environ.get("LLM_PROVIDER", "").strip().lower()
    api_key = os.environ.get("LLM_API_KEY", "").strip()
    model = os.environ.get("LLM_MODEL", "").strip()

    if not api_key:
        if k := (os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")):
            provider = provider or "gemini"
            api_key = k.strip()
        elif k := os.environ.get("OPENAI_API_KEY"):
            provider = provider or "openai"
            api_key = k.strip()
        elif k := os.environ.get("ANTHROPIC_API_KEY"):
            provider = provider or "anthropic"
            api_key = k.strip()

    provider = provider or "gemini"
    default_models = {
        "gemini": "gemini-3.1-flash-lite",
        "openai": "gpt-4o-mini",
        "anthropic": "claude-3-5-sonnet-latest",
    }
    model = model or default_models.get(provider, "gemini-3.1-flash-lite")

    cors_raw = os.environ.get(
        "CORS_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173,http://127.0.0.1:8000"
    )
    cors_origins = [c.strip() for c in cors_raw.split(",") if c.strip()]

    return Settings(
        quickshelf_base_url=os.environ.get("QUICKSHELF_BASE_URL", "http://127.0.0.1:8765").rstrip("/"),
        database_path=db_path,
        llm_provider=provider,
        llm_api_key=api_key,
        llm_model=model,
        cors_origins=cors_origins,
        log_level=os.environ.get("LOG_LEVEL", "INFO").upper(),
    )
