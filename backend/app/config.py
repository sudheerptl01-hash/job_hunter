from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ResumeLift AI"
    app_env: str = "development"
    api_prefix: str = "/api/v1"
    host: str = "0.0.0.0"
    port: int = 8000
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    frontend_app_url: str = "http://127.0.0.1:3000"

    database_url: str = "sqlite:///./backend/data/app.db"
    upload_dir: str = "./backend/data/uploads"
    market_data_path: str = "./backend/data/market_roles.json"
    prompt_dir: str = "./backend/prompts"
    qdrant_path: str = "./backend/data/qdrant"
    qdrant_url: str | None = None
    qdrant_api_key: str | None = None

    llm_provider: str = "ollama"
    embedding_provider: str = "ollama"
    ollama_base_url: str = "http://127.0.0.1:11434"
    ollama_chat_model: str = "llama3.1:8b"
    ollama_embedding_model: str = "nomic-embed-text"
    openai_api_key: str | None = None
    openai_chat_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"
    anthropic_api_key: str | None = None
    anthropic_chat_model: str = "claude-3-5-sonnet-latest"
    google_api_key: str | None = None
    google_chat_model: str = "gemini-2.5-flash"
    google_embedding_model: str = "gemini-embedding-001"
    google_client_id: str | None = None
    google_client_secret: str | None = None

    jwt_secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7

    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None
    stripe_pro_price_id: str | None = None
    stripe_premium_price_id: str | None = None

    chunk_size: int = 1200
    chunk_overlap: int = 180
    max_resume_characters: int = 14000
    free_monthly_analysis_limit: int = 3

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def database_path_obj(self) -> Path:
        if self.database_url.startswith("sqlite:///./"):
            return Path(self.database_url.replace("sqlite:///./", "")).resolve()
        return Path("./backend/data/app.db").resolve()

    @property
    def upload_dir_obj(self) -> Path:
        return Path(self.upload_dir).resolve()

    @property
    def market_data_obj(self) -> Path:
        return Path(self.market_data_path).resolve()

    @property
    def prompt_dir_obj(self) -> Path:
        return Path(self.prompt_dir).resolve()

    @property
    def qdrant_path_obj(self) -> Path:
        return Path(self.qdrant_path).resolve()

    @property
    def use_local_qdrant(self) -> bool:
        return not self.qdrant_url


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    settings = Settings()
    settings.database_path_obj.parent.mkdir(parents=True, exist_ok=True)
    settings.upload_dir_obj.mkdir(parents=True, exist_ok=True)
    if settings.use_local_qdrant:
        settings.qdrant_path_obj.mkdir(parents=True, exist_ok=True)
    return settings
