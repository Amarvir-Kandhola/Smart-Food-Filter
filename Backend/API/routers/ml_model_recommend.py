import pickle
from fastapi import APIRouter, HTTPException, Query
from pymongo import MongoClient
from typing import List, Dict, Any, Optional
import numpy as np
from functools import lru_cache
from ml_models.train_svd_model import train_svd_model
import pickle
import os
from pydantic import BaseModel
import logging

router = APIRouter()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("routers.ml_model_recommend")

# MongoDB connection - Use connection pooling settings
client = MongoClient("mongodb://localhost:27017/", 
                     maxPoolSize=50,  # Optimize connection pool
                     connectTimeoutMS=5000,
                     serverSelectionTimeoutMS=5000)
db = client["smart_food_db"]
food_collection = db["new_products"]

# Model file path
MODEL_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "../ml_models/svd_model.pkl"))

# Load the pre-trained SVD model once at startup - Fixed path using MODEL_PATH
svd_model = None
try:
    with open(MODEL_PATH, "rb") as file:
        svd_model = pickle.load(file)
except Exception as e:
    logger.error(f"Error loading SVD model: {str(e)}")

# Cache for food data - Using a dict with pre-allocated memory
food_cache = {}

class MLRecommendationResponse(BaseModel):
    user_id: int
    recommendations: List[Dict[str, Any]]
    count: int
    requested_count: int

# Cache the SVD predictions with larger cache size
@lru_cache(maxsize=10000)
def get_prediction(user_id: int, food_id: int) -> float:
    try:
        return svd_model.predict(user_id, food_id).est
    except Exception as e:
        logger.warning(f"Prediction error for user {user_id}, food {food_id}: {str(e)}")
        return 0.0

# Initialize food cache on startup with optimized MongoDB query
def initialize_food_cache():
    global food_cache
    # Use projection to fetch only needed fields and batch processing
    cursor = food_collection.find(
        {},
        {"product_id": 1, "product_name": 1, "ingredients_text": 1, "allergens_tags": 1, "nutriments": 1, "_id": 0}
    ).batch_size(1000)  # Larger batch size for better network utilization
    
    # Pre-allocate dictionary
    foods = list(cursor)
    food_cache = {}
    
    for food in foods:
        food_id = food.get("product_id")
        if food_id:  # Only process entries with valid IDs
            food_cache[food_id] = {
                "food_id": food_id,
                "name": food.get("product_name", "Unknown"),
                "ingredients": food.get("ingredients_text", "Unknown"),
                "nutriments": food.get("nutriments", {}),
                "allergens": food.get("allergens_tags", {})
            }
    
    logger.info(f"Food cache initialized with {len(food_cache)} items")
    return len(food_cache)

# Initialize cache at module load time
cache_size = initialize_food_cache()

@router.get("/ML_recommend/{user_id}", response_model=MLRecommendationResponse)
async def recommend_foods(
    user_id: int,
    num_recommendations: int = Query(10, description="Number of recommendations to return", gt=0, le=100)
):
    """
    Recommend foods for a given user based on their past interactions.
    Returns food name, ingredients, and predicted rating score.
    """
    # Check if user has any interactions in the database - Use count_documents with limit
    interaction_count = db["user_interactions"].count_documents({"user_id": user_id}, limit=1)
    if interaction_count == 0:
        raise HTTPException(
            status_code=400,
            detail="Not enough interactions. Please interact with more foods."
        )
    
    # Check if there are foods in the cache
    if not food_cache:
        # If cache is empty, try to initialize it
        cache_size = initialize_food_cache()
        if cache_size == 0:
            raise HTTPException(status_code=404, detail="No foods found in database")
   
    # Pre-calculate predictions for all foods
    # Sort once at the end
    recommendations = []
    
    # Pre-allocate memory for recommendations - only calculate top N*2 recommendations
    food_predictions = []
    
    # Only process a subset of foods for efficiency if cache is very large
    foods_to_process = food_cache.items()
    if len(food_cache) > 1000 and num_recommendations < 50:
        # Sample a reasonable number of foods to process instead of all
        import random
        food_items = list(food_cache.items())
        foods_to_process = random.sample(food_items, min(1000, len(food_items)))
    
    for food_id, food_data in foods_to_process:
        try:
            predicted_score = get_prediction(user_id, food_id)
            if predicted_score > 0:  # Only keep positive predictions
                food_predictions.append((predicted_score, food_id, food_data))
        except Exception as e:
            logger.warning(f"Error predicting for food {food_id}: {str(e)}")
            continue
    
    # Sort by prediction score and take top N
    food_predictions.sort(reverse=True)
    top_predictions = food_predictions[:num_recommendations]
    
    # Format the response
    recommendations = []
    for score, food_id, food_data in top_predictions:
        recommendation = food_data.copy()
        recommendation["predicted_rating"] = round(float(score), 2)
        recommendation["product_id"] = food_id
        recommendations.append(recommendation)
   
    return {
        "user_id": user_id,
        "recommendations": recommendations,
        "count": len(recommendations),
        "requested_count": num_recommendations
    }

# An endpoint to manually refresh the cache if needed
@router.post("/refresh-cache/")
async def refresh_cache():
    """Force refresh the food cache from the database"""
    cache_size = initialize_food_cache()
    return {"status": "success", "cache_size": cache_size}


@router.post("/train-svd-model", summary="Train SVD")
def train_svd():
    """
    Endpoint to trigger retraining of the SVD model.
    Trains a new model using the latest user interactions, saves it, and reloads it in memory.
    """
    global svd_model  # Update the in-memory model after retraining

    try:
        # Train a new SVD model
        train_svd_model()  # This function already saves the model (from a different file)

        # Reload the updated model
        with open(MODEL_PATH, "rb") as f:
            svd_model = pickle.load(f)

        return {"message": "SVD model retrained successfully and updated."}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error training model: {str(e)}")