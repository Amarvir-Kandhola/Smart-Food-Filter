from pydantic import BaseSettings
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Settings(BaseSettings):
    # General Settings
    PROJECT_NAME: str = "Smart Food Filter"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = True

    # PostgreSQL Database Configuration
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    POSTGRES_USER: str = "your_user"
    POSTGRES_PASSWORD: str = "your_password"
    POSTGRES_DB: str = "smart_food_db"
    POSTGRES_URL: str = f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{POSTGRES_DB}"

    # MongoDB Configuration
    MONGO_HOST: str = "localhost"
    MONGO_PORT: int = 27017
    MONGO_DB: str = "smart_food_db"
    MONGO_URL: str = f"mongodb://{MONGO_HOST}:{MONGO_PORT}"

    class Config:
        env_file = ".env"

# Instantiate the settings
settings = Settings()