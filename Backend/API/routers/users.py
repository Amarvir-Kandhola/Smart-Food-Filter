import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from pymongo.database import Database
from sqlalchemy.orm import Session

from database.mongo import INTERACTIONS, USERS, get_mongo_db
from database.postgres import get_session
from dependencies.auth import authorize_user, get_bearer_token, get_current_user, revoke_token
from models.postgres_models import User
from schemas import Preferences, PreferencesResponse, UserOut
from services.dietary import COMMON_ALLERGENS, DIETARY_RESTRICTIONS, normalize_preferences

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    """The user the access token belongs to."""
    return current_user


@router.get("/preference-options")
def get_preference_options():
    """Choices the preferences form offers. Disliked ingredients are free text."""
    return {"dietary_restrictions": DIETARY_RESTRICTIONS, "allergens": COMMON_ALLERGENS}


@router.get("/{user_id}", response_model=UserOut)
def get_user(user: User = Depends(authorize_user)):
    return user


@router.get("/{user_id}/preferences", response_model=PreferencesResponse)
def get_user_preferences(user: User = Depends(authorize_user), db: Database = Depends(get_mongo_db)):
    doc = db[USERS].find_one({"user_id": user.id}, {"_id": 0, "preferences": 1}) or {}
    # Stored data is returned as-is (normalised), without re-validating it
    return {"preferences": normalize_preferences(doc.get("preferences"))}


@router.put("/{user_id}/preferences", response_model=PreferencesResponse)
def update_preferences(
    preferences: Preferences,
    user: User = Depends(authorize_user),
    db: Database = Depends(get_mongo_db),
):
    db[USERS].update_one(
        {"user_id": user.id},
        {
            "$set": {
                "user_name": user.username,
                "preferences": preferences.model_dump(),
                "updated_at": datetime.now(timezone.utc),
            }
        },
        upsert=True,
    )
    return {"preferences": preferences}


@router.delete("/{user_id}")
def delete_user(
    user: User = Depends(authorize_user),
    token: str = Depends(get_bearer_token),
    session: Session = Depends(get_session),
    db: Database = Depends(get_mongo_db),
):
    """Delete the account, its preferences and its interactions."""
    db[USERS].delete_many({"user_id": user.id})
    removed = db[INTERACTIONS].delete_many({"user_id": user.id}).deleted_count
    # Tokens identify users by name, so stop this one working if the name is registered again
    revoke_token(db, token)
    session.delete(user)
    session.commit()
    logger.info("Deleted user %s and %d interactions", user.id, removed)
    return {"message": f"User {user.id} deleted successfully", "interactions_removed": removed}
