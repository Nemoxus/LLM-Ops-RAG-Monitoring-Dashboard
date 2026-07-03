from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    database_url: str
    sync_database_url: str
    gemini_api_key: str = ""
    openrouter_api_key: str = ""
    environment: str = "development"
    cors_origins: str = "http://localhost:3000"
    jwt_secret: str = "dev_secret"

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",")]

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


settings = Settings()
