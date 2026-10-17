import pymongo
import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity
from fastapi import APIRouter, HTTPException
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter()

# MongoDB connection
client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
users_collection = db["users"]
interactions_collection = db["user_interactions"]

def get_user_interactions():
    """Fetch user interactions from MongoDB and return as a DataFrame."""
    interactions = list(interactions_collection.find({}, {"_id": 0, "user_id": 1, "product_id": 1, "product_name": 1, "interaction_type": 1}))
    
    if not interactions:
        raise HTTPException(status_code=404, detail="No interactions found")
    
    return pd.DataFrame(interactions)

def get_user_preferences():
    """Fetch user preferences from MongoDB and return as a DataFrame."""
    users = list(users_collection.find({}, {"_id": 0, "user_id": 1, "preferences": 1}))
    
    if not users:
        raise HTTPException(status_code=404, detail="No user preferences found")
    
    # Convert preferences into feature vectors
    user_prefs = []
    for user in users:
        prefs = user.get("preferences", {})
        dietary = prefs.get("dietary_restrictions", [])
        allergens = prefs.get("allergens", [])
        dislikes = prefs.get("disliked_ingredients", [])

        # Create a combined feature list
        features = dietary + allergens + dislikes
        user_prefs.append({"user_id": user["user_id"], "features": features})

    return pd.DataFrame(user_prefs)

def encode_interactions(df):
    """Convert interaction types into numerical values."""
    interaction_mapping = {
        "viewed": 1,
        "liked": 3,
        "disliked": -2,
        "added_to_favorites": 5
    }
    df["interaction_score"] = df["interaction_type"].map(interaction_mapping)
    
    return df.pivot_table(index="user_id", columns="product_id", values="interaction_score", fill_value=0)

def compute_similarity(matrix):
    """Compute user similarity using cosine similarity."""
    similarity = cosine_similarity(matrix)
    return pd.DataFrame(similarity, index=matrix.index, columns=matrix.index)

def recommend_foods(user_id, top_n=5):
    """Generate collaborative filtering recommendations for a given user."""
    # Get interactions and preferences
    interaction_df = get_user_interactions()
    preference_df = get_user_preferences()

    # Encode interactions into a matrix
    interaction_matrix = encode_interactions(interaction_df)

    # Compute user similarity
    user_similarity = compute_similarity(interaction_matrix)

    if user_id not in user_similarity.index:
        raise HTTPException(status_code=404, detail="User not found in interactions")

    # Find similar users (excluding self)
    similar_users = user_similarity[user_id].drop(index=user_id).sort_values(ascending=False)
    
    # Get all liked foods from similar users, weighted by similarity score
    recommended_foods = []
    for similar_user, similarity_score in similar_users.items():
        # Get all positive interactions from this similar user
        positive_interactions = interaction_df[
            (interaction_df["user_id"] == similar_user) & 
            (interaction_df["interaction_score"] > 0)
        ]
        
        # Add each food with its weighted score
        for _, row in positive_interactions.iterrows():
            recommended_foods.append({
                "product_id": row["product_id"],
                "product_name": row["product_name"],
                "score": row["interaction_score"] * similarity_score
            })

    # Sort by weighted score and remove duplicates
    unique_foods = {}
    for food in recommended_foods:
        if food["product_id"] not in unique_foods or food["score"] > unique_foods[food["product_id"]]["score"]:
            unique_foods[food["product_id"]] = food

    # Sort by score and take top_n
    sorted_recommendations = sorted(unique_foods.values(), key=lambda x: x["score"], reverse=True)
    
    # Return exactly top_n recommendations (or fewer if not enough available)
    return {"user_id": user_id, "recommended_foods": sorted_recommendations[:top_n]}

@router.get("/recommend/{user_id}")
def get_recommendations(user_id: int, top_n: int = 5):
    """
    Get food recommendations for a user based on collaborative filtering.
    Parameters:
    - user_id: ID of the user to get recommendations for
    - top_n: Number of recommendations to return (default: 5)
    """
    try:
        logger.info(f"Getting {top_n} recommendations for user {user_id}")
        recommendations = recommend_foods(user_id, top_n)
        logger.info(f"Returning {len(recommendations['recommended_foods'])} recommendations")
        return recommendations
    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"Error generating recommendations: {str(e)}")
        raise HTTPException(status_code=500, detail="Internal Server Error")
