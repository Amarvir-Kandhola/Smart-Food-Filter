from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from pymongo import MongoClient
from fastapi.security import OAuth2PasswordBearer
import logging
import os
from dotenv import load_dotenv

from models.postgres_models import User
from database.postgres import get_db
from database.mongo import mongo_db
from schemas import UserCreate, ResetPasswordRequest, ResetPasswordConfirm

from fastapi.concurrency import run_in_threadpool  

# Synchronous MongoDB client
client = MongoClient("mongodb://localhost:27017/")
mongo_db = client["smart_food_db"]

router = APIRouter()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("routers.auth")

# Set up OAuth2 scheme (It matches the login route)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")

# Password hashing configuration
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT secret key & algorithm
load_dotenv()
SECRET_KEY = os.environ["JWT_SECRET_KEY"]
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

PASSWORD_RESET_EXPIRE_MINUTES = 15

# Blacklisted tokens collection
blacklisted_tokens = mongo_db["blacklisted_tokens"]

# Function to hash password
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

# Function to verify password
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

# Function to create a JWT token
def create_access_token(data: dict, expires_delta: timedelta):
    to_encode = data.copy()
    expire = datetime.utcnow() + expires_delta
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

@router.post("/signup/")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    """
    Signup a new user and store hashed password in the database.
    """
    # Check if the username already exists
    db_user = db.query(User).filter(User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")

    # Hash the password before storing it
    hashed_password = hash_password(user.password)
    db_user = User(username=user.username, password_hash=hashed_password)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Insert the user into MongoDB with default preferences
    mongo_db["users"].insert_one({
        "user_id": db_user.id,
        "user_name": db_user.username,
        "preferences": {  # Default empty preferences, can be updated later
            "dietary_restrictions": [],
            "allergens": [],
            "disliked_ingredients": []
        },
        "created_at": datetime.utcnow()
    })

    return {"message": "User created successfully", "user_id": db_user.id}

@router.post("/login/")
def login_user(user: UserCreate, db: Session = Depends(get_db)):
    """
    Login a user and generate a JWT token.
    """
    db_user = db.query(User).filter(User.username == user.username).first()
    if not db_user or not verify_password(user.password, db_user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password")

    # Generate JWT token
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(data={"sub": user.username}, expires_delta=access_token_expires)

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "user_id": db_user.id,
            "username": db_user.username,
        }
    }


@router.post("/logout/")
async def logout_user(authorization: str = Header(None)):
    """
    Logout a user by blacklisting their token.
    """
    logger.info(f"Authorization header received: {authorization}")  # Debugging log

    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization header missing")

    # Extract the token from the "Bearer <token>" format
    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise HTTPException(status_code=401, detail="Invalid authentication scheme")
    except ValueError:
        raise HTTPException(status_code=401, detail="Invalid authorization header")

    try:
        # Decode the token
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        exp = payload.get("exp")

        if not exp:
            raise HTTPException(status_code=400, detail="Invalid token")

        # FIX: Remove `await`, as `insert_one` is not async
        blacklisted_tokens.insert_one({"token": token, "exp": datetime.utcfromtimestamp(exp)})

        return {"message": "Successfully logged out"}
    
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid token")

    

# Function to create a password reset token
def create_reset_token(username: str):
    expire = datetime.utcnow() + timedelta(minutes=PASSWORD_RESET_EXPIRE_MINUTES)
    payload = {"sub": username, "exp": expire}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)


@router.post("/reset-password/")
def request_password_reset(request: ResetPasswordRequest, db: Session = Depends(get_db)):
    """
    Step 1: User requests a password reset. We generate and return a reset token.
    """
    user = db.query(User).filter(User.username == request.username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Generate reset token and return it to the user
    reset_token = create_reset_token(user.username)

    return {"message": "Use this token to reset your password", "reset_token": reset_token}


@router.post("/reset-password/confirm/")
def confirm_password_reset(request: ResetPasswordConfirm, db: Session = Depends(get_db)):
    """
    Step 2: User provides reset token and new password.
    """
    try:
        payload = jwt.decode(request.token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid or expired token")

    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Update password in PostgreSQL
    hashed_password = hash_password(request.new_password)
    user.password_hash = hashed_password
    db.commit()

    return {"message": "Password successfully reset"}


# Below is commented out, as it was used to sync users from PostgreSQL to MongoDB
# However I don't want the users to be able to do this, as it's beyond their scope

"""
def sync_users_to_mongo(db: Session):
    
    # Synchronize users from PostgreSQL to MongoDB.
    
    postgres_users = db.query(User).all()

    for user in postgres_users:
        # Check if user exists in MongoDB
        mongo_user = mongo_db["users"].find_one({"user_id": user.id})
        
        if not mongo_user:
            # Insert into MongoDB
            mongo_db["users"].insert_one({
                "user_id": user.id,
                "user_name": user.username,
                "preferences": {
                    "dietary_restrictions": [],
                    "allergens": [],
                    "disliked_ingredients": []
                },
                "created_at": datetime.utcnow()
            })
            logger.info(f"Synced user {user.id} to MongoDB")

"""

"""
@router.post("/sync-users/")
async def sync_users(db: Session = Depends(get_db)):
    
    # Manually trigger synchronization.
    
    await run_in_threadpool(sync_users_to_mongo, db)  # Run in a thread pool
    return {"message": "Users synchronized successfully"}

"""