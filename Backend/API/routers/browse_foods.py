from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from pymongo import MongoClient
from enum import Enum
from datetime import datetime
from pydantic import BaseModel, Field 

# MongoDB setup
client = MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
users_collection = db["users"]
foods_collection = db["new_products"]
interactions_collection = db["user_interactions"]
router = APIRouter()


@router.get("/foods/")
def browse_foods(
    limit: int = Query(10, description="Number of items to return (default: 10)", gt=0),
    skip: int = Query(0, description="Number of items to skip (for pagination)", ge=0)
):
    """
    Browse food products with pagination.
    This endpoint allows users to browse the food database.
    """
    # Fetch food products with pagination
    foods = list(foods_collection.find(
        {},  # No filtering, fetch all documents
        {"_id": 0, "product_id": 1, "product_name": 1, "allergens": 1, "ingredients": 1, "nutriments": 1}
    ).skip(skip).limit(limit))

    if not foods:
        raise HTTPException(status_code=404, detail="No products found.")

    return {"count": len(foods), "foods": foods}
