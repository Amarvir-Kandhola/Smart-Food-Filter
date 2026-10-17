from fastapi import APIRouter, HTTPException, Query
from pymongo import MongoClient
from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum
from datetime import datetime
from bson import ObjectId  # Import ObjectId from bson

# MongoDB connection
client = MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
interactions_collection = db["user_interactions"]
foods_collection = db["new_products"]  # Collection containing food products
users_collection = db["users"]  # Collection containing user data

# Define Enum for interaction types (Dropdown in Swagger)
class InteractionType(str, Enum):
    viewed = "viewed"
    liked = "liked"
    disliked = "disliked"
    added_to_favorites = "added_to_favorites"

# Pydantic model for user interactions
class UserInteraction(BaseModel):
    user_id: int
    product_id: str
    interaction_type: InteractionType = Field(
        ...,
        description="Select an interaction type",
        example="viewed"  # Example value for Swagger UI
    )
    product_name: str  # Make product_name required
    timestamp: datetime = Field(default_factory=datetime.utcnow)  # Auto-generated timestamp

# FastAPI Router
router = APIRouter()

@router.post("/")
def log_interaction(
    user_id: int,
    product_id: str,
    product_name: str,
    interaction_type: InteractionType = Query(..., description="Select an interaction type")
):
    """
    Toggle interaction: If it exists, delete it; otherwise insert it.
    """
    # Validate user
    valid_user = users_collection.find_one({"user_id": user_id})
    if not valid_user:
        raise HTTPException(status_code=404, detail=f"User with ID '{user_id}' not found.")
    
    # Validate food
    valid_food = foods_collection.find_one({"product_id": product_id})
    if not valid_food:
        raise HTTPException(status_code=404, detail=f"Food product '{product_id}' not found.")
    
    # Create the query to identify this specific interaction
    interaction_query = {
        "user_id": user_id,
        "product_id": product_id,
        "interaction_type": interaction_type
    }
    
    # Try to find ALL matching interactions (to check for duplicates)
    existing_interactions = list(interactions_collection.find(interaction_query))
    
    # If any interactions exist, delete ALL of them to ensure clean state
    if existing_interactions:
        delete_result = interactions_collection.delete_many(interaction_query)
        return {
            "message": f"{interaction_type} interaction removed",
            "removed_count": delete_result.deleted_count
        }
    else:
        # Insert new interaction if none exist
        new_interaction = {
            "user_id": user_id,
            "product_id": product_id,
            "product_name": product_name,
            "interaction_type": interaction_type,
            "timestamp": datetime.utcnow()
        }
        
        insert_result = interactions_collection.insert_one(new_interaction)
        return {
            "message": f"{interaction_type} interaction logged",
            "inserted_id": str(insert_result.inserted_id)
        }


@router.delete("/{interaction_id}")
def delete_interaction(interaction_id: str):
    """Delete a specific interaction by its ID."""
    try:
        obj_id = ObjectId(interaction_id)
    except:
        raise HTTPException(status_code=400, detail="Invalid interaction ID")
    
    # Check if interaction exists
    interaction = interactions_collection.find_one({"_id": obj_id})
    if not interaction:
        raise HTTPException(status_code=404, detail="Interaction not found")
    
    # Delete the interaction
    result = interactions_collection.delete_one({"_id": obj_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Interaction not found")
    
    return {"message": "Interaction deleted successfully"}


@router.get("/{user_id}")
def get_user_interactions(user_id: int):
    """
    Retrieve all interactions for a given user.
    """
    # Check if the user_id is valid
    valid_user = users_collection.find_one({"user_id": user_id})
    if not valid_user:
        raise HTTPException(
            status_code=404,
            detail=f"User with ID '{user_id}' not found."
        )

    # Fetch interactions
    #interactions = list(interactions_collection.find({"user_id": user_id}, {"_id": 0}))

    # Fetch interactions and include _id
    interactions = []
    for doc in interactions_collection.find({"user_id": user_id}):
        doc["_id"] = str(doc["_id"])  # Convert ObjectId to string
        interactions.append(doc)

    if not interactions:
        raise HTTPException(status_code=404, detail="No interactions found for this user.")

    # Count total interactions
    total_interactions = len(interactions)

    # Count each interaction type
    interaction_counts = {
        "viewed": sum(1 for i in interactions if i["interaction_type"] == "viewed"),
        "liked": sum(1 for i in interactions if i["interaction_type"] == "liked"),
        "disliked": sum(1 for i in interactions if i["interaction_type"] == "disliked"),
        "added_to_favorites": sum(1 for i in interactions if i["interaction_type"] == "added_to_favorites"),
    }

    return {
        "user_id": user_id,
        "total_interactions": total_interactions,
        "interaction_counts": interaction_counts,
        "interactions": interactions
    }