"""Application configuration loaded from environment and `.env`.

Only values a user genuinely chooses live here. Anything the portal already
knows, such as the workweek, the placement location, and the internship window,
is read from the account profile instead of being duplicated in `.env`.
"""

from pathlib import Path

from pydantic_settings import BaseSettings

PROJECT_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = PROJECT_DIR / ".env"


class Settings(BaseSettings):
    """Application settings loaded from environment variables and `.env`."""

    siapkerja_username: str = ""
    siapkerja_password: str = ""
    clock_in_time: str = "16:00"
    reminder_times: str = "16:00,21:00"
    activity_log: str = ""
    lesson_learned: str = ""
    obstacles: str = ""
    telegram_bot_token: str = ""
    telegram_chat_id: str = ""
    ntfy_server: str = "https://ntfy.sh"
    ntfy_topic: str = ""

    api_base: str = "https://monev-api.maganghub.kemnaker.go.id/api/v1"
    auth_base: str = "https://account.kemnaker.go.id"

    model_config = {
        "env_file": ENV_FILE,
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


settings = Settings()
