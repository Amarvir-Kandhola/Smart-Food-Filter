"""Application settings, read from environment variables (and Backend/API/.env)."""
import logging
import os
import secrets
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

API_DIR = Path(__file__).resolve().parent
load_dotenv(API_DIR / ".env")

logger = logging.getLogger(__name__)


def _env_list(name: str, default: str) -> list[str]:
    return [item.strip() for item in os.getenv(name, default).split(",") if item.strip()]


def _jwt_secret() -> str:
    secret = os.getenv("JWT_SECRET_KEY")
    if secret:
        return secret
    logger.warning("JWT_SECRET_KEY is not set; using a random key, so logins reset when the server restarts")
    return secrets.token_hex(32)


@dataclass
class Settings:
    postgres_url: str = field(
        default_factory=lambda: os.getenv("POSTGRES_URL", "postgresql://postgres:postgres@localhost:5432/smart_food_db")
    )
    mongo_url: str = field(default_factory=lambda: os.getenv("MONGO_URL", "mongodb://localhost:27017"))
    mongo_db: str = field(default_factory=lambda: os.getenv("MONGO_DB", "smart_food_db"))

    jwt_secret_key: str = field(default_factory=_jwt_secret)
    access_token_expire_minutes: int = field(
        default_factory=lambda: int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    )
    reset_token_expire_minutes: int = 15

    cors_origins: list[str] = field(
        default_factory=lambda: _env_list("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    )

    # Generated recommender files (see README step 5)
    data_dir: Path = field(default_factory=lambda: Path(os.getenv("DATA_DIR", API_DIR / "utils")))
    svd_model_path: Path = field(
        default_factory=lambda: Path(os.getenv("SVD_MODEL_PATH", API_DIR / "ml_models" / "svd_model.pkl"))
    )

    # Local GPT4All chatbot model
    chatbot_model_dir: Path = field(
        default_factory=lambda: Path(os.getenv("CHATBOT_MODEL_DIR", API_DIR / "chatbot_model"))
    )
    chatbot_model_name: str = field(
        default_factory=lambda: os.getenv("CHATBOT_MODEL_NAME", "qwen2-1_5b-instruct-q4_0.gguf")
    )
    chatbot_device: str = field(default_factory=lambda: os.getenv("CHATBOT_DEVICE", "gpu"))


settings = Settings()
