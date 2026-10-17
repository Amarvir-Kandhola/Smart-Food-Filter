"""MongoDB access. Products, preferences, interactions and revoked tokens live here."""
import logging
from functools import lru_cache

from pymongo import ASCENDING, MongoClient
from pymongo.database import Database

from config import settings

logger = logging.getLogger(__name__)

PRODUCTS = "new_products"
USERS = "users"
INTERACTIONS = "user_interactions"
REVOKED_TOKENS = "blacklisted_tokens"


@lru_cache(maxsize=1)
def get_client() -> MongoClient:
    # MongoClient connects lazily, so creating it never blocks start-up.
    # tz_aware makes timestamps come back as UTC, so the frontend shows the right local time.
    return MongoClient(settings.mongo_url, serverSelectionTimeoutMS=5000, tz_aware=True)


def get_mongo_db() -> Database:
    """FastAPI dependency (and plain helper for scripts) returning the app database."""
    return get_client()[settings.mongo_db]


def ensure_indexes(db: Database) -> None:
    """Create the indexes the API relies on. Safe to run repeatedly."""
    db[USERS].create_index([("user_id", ASCENDING)])
    db[INTERACTIONS].create_index([("user_id", ASCENDING)])
    db[INTERACTIONS].create_index([("product_id", ASCENDING)])
    db[PRODUCTS].create_index([("product_id", ASCENDING)])
    db[REVOKED_TOKENS].create_index([("token_hash", ASCENDING)])
    # Revoked tokens are deleted once they would have expired anyway
    db[REVOKED_TOKENS].create_index([("exp", ASCENDING)], expireAfterSeconds=0)
