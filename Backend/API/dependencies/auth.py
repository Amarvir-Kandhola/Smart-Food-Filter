"""Password hashing, JWTs and the dependencies that protect user-specific endpoints."""
import hashlib
import hmac
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pymongo.database import Database
from sqlalchemy import select
from sqlalchemy.orm import Session

from config import settings
from database.mongo import REVOKED_TOKENS, get_mongo_db
from database.postgres import get_session
from models.postgres_models import User

ALGORITHM = "HS256"
ACCESS = "access"
RESET = "reset"

bearer_scheme = HTTPBearer(auto_error=False)


def _password_bytes(password: str) -> bytes:
    # bcrypt only uses the first 72 bytes; newer bcrypt versions raise instead of truncating
    return password.encode("utf-8")[:72]


def hash_password(password: str) -> str:
    return bcrypt.hashpw(_password_bytes(password), bcrypt.gensalt()).decode()


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(_password_bytes(password), password_hash.encode())
    except ValueError:
        return False


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def password_fingerprint(password_hash: str) -> str:
    """Changes whenever the password changes, so a reset token can only be used once."""
    return hmac.new(settings.jwt_secret_key.encode(), password_hash.encode(), hashlib.sha256).hexdigest()[:16]


def create_token(username: str, token_type: str, expires_in: timedelta, **claims) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": username, "type": token_type, "iat": now, "exp": now + expires_in, **claims}
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=ALGORITHM)


def create_access_token(username: str) -> str:
    return create_token(username, ACCESS, timedelta(minutes=settings.access_token_expire_minutes))


def create_reset_token(user: User) -> str:
    return create_token(
        user.username,
        RESET,
        timedelta(minutes=settings.reset_token_expire_minutes),
        pwd=password_fingerprint(user.password_hash),
    )


def decode_token(token: str, token_type: str) -> dict:
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")
    if payload.get("type") != token_type or not payload.get("sub"):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid token")
    return payload


def revoke_token(db: Database, token: str) -> None:
    """Store a hash of the token until it would have expired anyway."""
    payload = decode_token(token, ACCESS)
    db[REVOKED_TOKENS].update_one(
        {"token_hash": token_hash(token)},
        {"$set": {"exp": datetime.fromtimestamp(payload["exp"], timezone.utc)}},
        upsert=True,
    )


def get_bearer_token(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)) -> str:
    if credentials is None:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED, "Not authenticated", headers={"WWW-Authenticate": "Bearer"}
        )
    return credentials.credentials


def get_current_user(
    token: str = Depends(get_bearer_token),
    session: Session = Depends(get_session),
    db: Database = Depends(get_mongo_db),
) -> User:
    payload = decode_token(token, ACCESS)
    if db[REVOKED_TOKENS].find_one({"token_hash": token_hash(token)}, {"_id": 1}):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token has been revoked")
    user = session.scalar(select(User).where(User.username == payload["sub"]))
    if user is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "User no longer exists")
    return user


def authorize_user(user_id: int, current_user: User = Depends(get_current_user)) -> User:
    """For endpoints with a user_id path or query parameter: only that user may call them."""
    if current_user.id != user_id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You can only access your own data")
    return current_user
