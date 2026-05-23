from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # OpenAI
    openai_api_key: str
    openai_chat_model: str = "gpt-4.1-mini"
    openai_embedding_model: str = "text-embedding-3-small"

    # Database
    database_url: str = "postgresql+psycopg://maria:maria123@localhost:5432/maria_faq"
    database_url_sync: str = "postgresql://maria:maria123@localhost:5432/maria_faq"

    # Telegram
    telegram_bot_token: str = ""

    # Backend URL used by tools to call the API (self-call)
    # For Docker: http://backend:8000  |  For local dev: http://localhost:8000
    backend_url: str = "http://localhost:8000"

    # RAG
    rag_top_k: int = 5
    chunk_size: int = 500
    chunk_overlap: int = 50

    # CORS
    frontend_origins: str = "http://localhost:5173,http://localhost:3000"

    @property
    def allowed_origins(self) -> list[str]:
        return [o.strip() for o in self.frontend_origins.split(",") if o.strip()]


settings = Settings()
