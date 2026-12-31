
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    # Application
    app_name: str = "TraceBack AI Service"
    app_version: str = "1.0.0"
    environment: str = "development"

    # Server
    host: str = "0.0.0.0"
    port: int = 8005

    # Internal service authentication
    ai_report_api_key: SecretStr | None = None
    ai_complaint_api_key: SecretStr | None = None
    ai_notification_api_key: SecretStr | None = None

    # Service URLs: include the mounted API prefix
    report_service_url: str
    complaint_service_url: str
    notification_service_url: str

    # Matching
    match_threshold: float = 0.80

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
