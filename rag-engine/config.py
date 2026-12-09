from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parent.parent
MODEL_DIRECTORY = PROJECT_ROOT / ".model-cache"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=PROJECT_ROOT / ".env", extra="ignore"
    )
    database_url: str
    rag_service_token: str = Field(min_length=32)
    groq_api_key: str = Field(min_length=1)
    generation_model: str = "openai/gpt-oss-120b"
    evaluation_model: str = "openai/gpt-oss-20b"


@lru_cache
def settings() -> Settings:
    return Settings()
