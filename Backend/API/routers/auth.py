from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from config import settings
from database.mongo import USERS, get_mongo_db
from database.postgres import get_session
from dependencies.auth import (
    RESET,
    create_access_token,
    create_reset_token,
    decode_token,
    get_bearer_token,
    hash_password,
    password_fingerprint,
    revoke_token,
    verify_password,
)
from models.postgres_models import User
from schemas import LoginRequest, ResetPasswordConfirm, ResetPasswordRequest, SignupRequest, TokenResponse, UserOut

router = APIRouter()

EMPTY_PREFERENCES = {"dietary_restrictions": [], "allergens": [], "disliked_ingredients": []}


def _find_user(session: Session, username: str) -> User | None:
    return session.scalar(select(User).where(User.username == username))


@router.post("/signup/", status_code=status.HTTP_201_CREATED)
def signup(request: SignupRequest, session: Session = Depends(get_session), db: Database = Depends(get_mongo_db)):
    """Create an account in PostgreSQL and an empty preferences document in MongoDB."""
    if _find_user(session, request.username):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Username already registered")

    user = User(username=request.username, password_hash=hash_password(request.password))
    session.add(user)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Username already registered")
    session.refresh(user)

    db[USERS].update_one(
        {"user_id": user.id},
        {
            "$set": {"user_name": user.username},
            "$setOnInsert": {"preferences": EMPTY_PREFERENCES, "created_at": datetime.now(timezone.utc)},
        },
        upsert=True,
    )
    return {"message": "User created successfully", "user_id": user.id}


@router.post("/login/", response_model=TokenResponse)
def login(request: LoginRequest, session: Session = Depends(get_session)):
    user = _find_user(session, request.username)
    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid username or password")
    return TokenResponse(
        access_token=create_access_token(user.username),
        expires_in=settings.access_token_expire_minutes * 60,
        user=UserOut.model_validate(user),
    )


@router.post("/logout/")
def logout(token: str = Depends(get_bearer_token), db: Database = Depends(get_mongo_db)):
    """Revoke the access token so it can't be used again."""
    revoke_token(db, token)
    return {"message": "Successfully logged out"}


@router.post("/reset-password/")
def request_password_reset(request: ResetPasswordRequest, session: Session = Depends(get_session)):
    """Step 1: issue a short-lived reset token.

    There is no email service, so the token is returned directly. That means anyone who
    knows a username can reset its password; fine for a local demo, not for production.
    """
    user = _find_user(session, request.username)
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    return {
        "message": "Use this token to reset your password",
        "reset_token": create_reset_token(user),
        "expires_in": settings.reset_token_expire_minutes * 60,
    }


@router.post("/reset-password/confirm/")
def confirm_password_reset(request: ResetPasswordConfirm, session: Session = Depends(get_session)):
    """Step 2: set a new password using the reset token."""
    try:
        payload = decode_token(request.token, RESET)
    except HTTPException:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid or expired token")

    user = _find_user(session, payload["sub"])
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    if payload.get("pwd") != password_fingerprint(user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This reset token has already been used")

    user.password_hash = hash_password(request.new_password)
    session.commit()
    return {"message": "Password successfully reset"}
