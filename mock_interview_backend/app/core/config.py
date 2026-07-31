from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator
import urllib.parse

class Settings(BaseSettings):
    DATABASE_URL: str
    LLM_BASE_URL: str
    LLM_API_KEY: str
    LLM_MODEL: str

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def clean_database_url(cls, v: str) -> str:
        if not v:
            return v
        try:
            # Handle special characters in password by URL encoding them
            scheme, rest = v.split("://", 1)
            user_pass, host_db = rest.rsplit("@", 1)
            if ":" in user_pass:
                user, password = user_pass.split(":", 1)
                # Only encode if it isn't already URL-encoded
                if "%" not in password:
                    password = urllib.parse.quote_plus(password)
                return f"{scheme}://{user}:{password}@{host_db}"
        except Exception:
            pass
        return v

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
