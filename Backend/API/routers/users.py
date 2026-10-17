from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from models.postgres_models import User
from database.postgres import get_db
from models.mongo_models import UserSchema
from database.mongo import mongo_db
from schemas import UserCreate, UserSchema, PreferencesUpdate
from datetime import datetime
from bson import SON  # SON is imported to preserve field order

router = APIRouter()

@router.get("/{user_id}", response_model=UserSchema)
def get_user(user_id: int, db: Session = Depends(get_db)):
    """
    Retrieve user details from PostgreSQL.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.get("/by-username/{username}", response_model=UserSchema)
def get_user_by_username(username: str, db: Session = Depends(get_db)):
    """Retrieve user details by username"""
    user = db.query(User).filter(User.username == username).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.get("/", response_model=dict)
def get_all_users(db: Session = Depends(get_db)):
    """
    Retrieve all users from PostgreSQL and return the total count.
    """
    users = db.query(User).all()
    total_users = len(users)
    
    return {"total_users": total_users, "users": users}


@router.put("/{user_id}/preferences")
async def update_preferences(user_id: int, preferences_update: PreferencesUpdate, db: Session = Depends(get_db)):
    """
    Update or insert user preferences in MongoDB under a nested `preferences` field.
    """
    # Check if user exists in PostgreSQL
    db_user = db.query(User).filter(User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")

    # Use SON to enforce field order
    update_data = SON([
        ("user_id", db_user.id),  # Ensure user_id is stored correctly
        ("user_name", db_user.username),  # Ensure correct username
        ("preferences", {  # Nest preferences inside the `preferences` field
            "dietary_restrictions": preferences_update.dietary_restrictions,
            "allergens": preferences_update.allergens,
            "disliked_ingredients": preferences_update.disliked_ingredients
        }),
        ("updated_at", datetime.utcnow())  # 'updated_at' at the end to indicate last modification
    ])

    # Update or insert preferences in MongoDB
    await mongo_db["users"].update_one(
        {"user_id": db_user.id},  
        {"$set": update_data},
        upsert=True  
    )

    return {"message": "Preferences updated successfully"}


@router.get("/{user_id}/preferences")
async def get_user_preferences(user_id: int):
    """
    Retrieve user preferences from MongoDB.
    """
    user_prefs = await mongo_db["users"].find_one({"user_id": user_id}, {"_id": 0, "preferences": 1})
    
    if not user_prefs:
        raise HTTPException(status_code=404, detail="User preferences not found")

    return user_prefs

@router.delete("/{user_id}")
def delete_user(user_id: int, db: Session = Depends(get_db)):
    """
    Delete a user from PostgreSQL and MongoDB.
    """
    # First check if user exists in PostgreSQL
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    try:
        # Delete from MongoDB first
        mongo_db["users"].delete_one({"user_id": user_id})
        
        # Then delete from PostgreSQL
        db.delete(user)
        db.commit()
        
        return {"message": f"User {user_id} deleted successfully from both databases"}
        
    except Exception as e:
        # If something goes wrong with MongoDB deletion, rollback PostgreSQL
        db.rollback()
        logger.error(f"Error deleting user {user_id}: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error deleting user: {str(e)}"
        )