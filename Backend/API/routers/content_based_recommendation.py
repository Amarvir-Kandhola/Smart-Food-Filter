import pymongo
import pandas as pd
import pickle
import os
import numpy as np
import logging
from fastapi import APIRouter, HTTPException, Query
from scipy.sparse import load_npz
from sklearn.metrics.pairwise import cosine_similarity
from functools import lru_cache
import re
from typing import Dict, Set, List, Tuple

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Define FastAPI router
router = APIRouter()

# MongoDB connection
client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
interactions_collection = db["user_interactions"]
food_collection = db["new_products"]
users_collection = db["users"]

# Ensure indexes are created (add this once during application startup)
def create_indexes():
    interactions_collection.create_index([("user_id", pymongo.ASCENDING)])
    food_collection.create_index([("product_id", pymongo.ASCENDING)])
    users_collection.create_index([("user_id", pymongo.ASCENDING)])

create_indexes()

@lru_cache(maxsize=1)
def load_data():
    """Load and cache TF-IDF data and food dataset"""

    # Define paths to required data files
    tfidf_vectorizer_path = "utils/tfidf_vectorizer.pkl"
    tfidf_matrix_path = "utils/tfidf_vectors.npz"
    food_data_path = "utils/food_text_data.csv"
    
    # Verify all required files exist
    if not all(os.path.exists(path) for path in [tfidf_vectorizer_path, tfidf_matrix_path, food_data_path]):
        raise FileNotFoundError("Required files not found. Ensure TF-IDF data and food dataset exist.")
    
    # Load TF-IDF vectorizer from pickle file
    with open(tfidf_vectorizer_path, "rb") as f:
        vectorizer = pickle.load(f)
    
    # Load sparse TF-IDF matrix
    tfidf_matrix = load_npz(tfidf_matrix_path)
    
    # Load food csv - use only necessary columns to reduce memory usage
    food_df = pd.read_csv(food_data_path, dtype=str, usecols=["food_id", "product_name", "text"])
    
    # Validate required columns exist
    required_columns = ["food_id", "product_name", "text"]
    for col in required_columns:
        if col not in food_df.columns:
            raise ValueError(f"Missing required column: {col}")
    
    # Standardize column name
    food_df.rename(columns={"food_id": "product_id"}, inplace=True)
    
    # Create mappings - use dictionaries for faster lookups
    product_to_index = {pid: idx for idx, pid in enumerate(food_df["product_id"])}
    product_id_to_name = dict(zip(food_df["product_id"], food_df["product_name"]))

    return vectorizer, tfidf_matrix, food_df, product_to_index, product_id_to_name

# Cache user preferences to avoid repeated database lookups
@lru_cache(maxsize=100)
def get_user_preferences(user_id: int) -> Dict:
    """Get and cache user preferences"""
    user = users_collection.find_one(
        {"user_id": user_id},
        {"_id": 0, "preferences": 1}
    )
    
    if not user or "preferences" not in user:
        raise HTTPException(status_code=404, detail="User preferences not found.")
    
    return user["preferences"]

# Precompile regex pattern builder
def build_regex_pattern(terms: List[str]):
    """Build and compile a regex pattern for efficient filtering"""
    if not terms:
        return None
    return re.compile('|'.join(map(re.escape, terms)))

# Extract user interactions efficiently
def process_user_interactions(user_id: int) -> Tuple[Dict[str, int], Dict[str, int], Set[str], Set[str]]:
    """Process user interactions efficiently with a single DB query"""
    # Get user's past interactions with projection to limit data
    interactions = list(interactions_collection.find(
        {"user_id": user_id}, 
        {"_id": 0, "product_id": 1, "interaction_type": 1}
    ))
    
    if not interactions:
        raise HTTPException(status_code=404, detail="No interactions found for this user.")

    # Process interactions more efficiently
    liked_foods = {}
    viewed_foods = {}
    disliked_foods = set()
    
    for i in interactions:
        prod_id = i["product_id"]
        interaction_type = i["interaction_type"]
        
        if interaction_type == "liked":
            liked_foods[prod_id] = 3
        elif interaction_type == "viewed":
            viewed_foods[prod_id] = 1
        elif interaction_type == "disliked":
            disliked_foods.add(prod_id)

    all_interacted = set(liked_foods) | set(viewed_foods) | disliked_foods
    
    if not liked_foods:
        raise HTTPException(status_code=400, detail="No positive interactions to base recommendations on.")
        
    return liked_foods, viewed_foods, disliked_foods, all_interacted

@router.get("/user_recommendations/{user_id}")
def recommend_for_user(
    user_id: int,
    num_recommendations: int = Query(5, description="Number of recommendations to return", gt=0, le=100)
):
    try:
        logger.info(f"Fetching {num_recommendations} content-based recommendations for user {user_id}")
        
        # Load cached data
        _, tfidf_matrix, food_df, product_to_index, product_id_to_name = load_data()
        
        # Retrieve user preferences
        preferences = get_user_preferences(user_id)
        disliked_ingredients = [item.lower() for item in preferences.get("disliked_ingredients", [])]
        allergens = [item.lower() for item in preferences.get("allergens", [])]
        dietary_preferences = set(preferences.get("dietary_preferences", []))
        forbidden_terms = disliked_ingredients + allergens

        # Precompile regex pattern for forbidden terms
        regex_pattern = build_regex_pattern(forbidden_terms)

        # Get user's past interactions
        liked_foods, viewed_foods, disliked_foods, all_interacted = process_user_interactions(user_id)
        
        # Convert product IDs to matrix indices - do this in one go with list comprehension
        liked_indices = [idx for pid, idx in product_to_index.items() if pid in liked_foods]
        
        if not liked_indices:
            raise HTTPException(status_code=400, detail="Liked foods not found in dataset.")

        # Calculate similarities - use a more efficient approach
        # First calculate liked similarities
        liked_vectors = tfidf_matrix[liked_indices]
        liked_similarities = cosine_similarity(liked_vectors, tfidf_matrix)[0]
        
        # Calculate viewed similarities if any
        if viewed_foods:
            viewed_indices = [idx for pid, idx in product_to_index.items() if pid in viewed_foods]
            if viewed_indices:
                viewed_vectors = tfidf_matrix[viewed_indices]
                viewed_similarities = cosine_similarity(viewed_vectors, tfidf_matrix)[0]
                combined_similarities = liked_similarities + 0.5 * viewed_similarities
            else:
                combined_similarities = liked_similarities
        else:
            combined_similarities = liked_similarities

        # Get top candidates - use argsort for better performance with large datasets
        target_candidates = min(num_recommendations * 5, len(combined_similarities) - 1)
        candidate_indices = np.argsort(-combined_similarities)[:target_candidates]
        
        # Map indices back to product IDs only for top candidates to reduce processing
        candidate_product_ids = [
            food_df.iloc[idx]['product_id'] for idx in candidate_indices 
            if food_df.iloc[idx]['product_id'] not in all_interacted
        ]
        
        # Bulk fetch products in a single query
        products = list(food_collection.find(
            {"product_id": {"$in": candidate_product_ids[:num_recommendations*3]}},
            {"_id": 0, "product_id": 1, "ingredients_text": 1, "dietary_info": 1, 
             "allergens_tags": 1, "nutriments": 1}
        ))
        
        # Convert to a dictionary for O(1) lookups
        products_dict = {p["product_id"]: p for p in products}
        
        recommendations = []
        
        # Process filtered candidates in order of similarity
        for product_id in candidate_product_ids:
            product = products_dict.get(product_id)
            if not product:
                continue
                
            ingredients = product.get("ingredients_text", "").lower()
            
            # Skip if contains forbidden terms
            if regex_pattern and regex_pattern.search(ingredients):
                continue

            # Calculate score
            dietary_info = set(product.get("dietary_info", []))
            dietary_match = len(dietary_info & dietary_preferences)
            idx = product_to_index[product_id]
            score = float(combined_similarities[idx]) + (0.2 * dietary_match)

            recommendations.append({
                "product_id": product_id,
                "score": score,
                "product_name": product_id_to_name.get(product_id, ""),
                "ingredients": ingredients,
                "allergens": product.get("allergens_tags", []),
                "nutriments": product.get("nutriments", {})
            })
            
            if len(recommendations) >= num_recommendations:
                break
        
        # Fallback to random if needed
        if not recommendations:
            logger.warning("Using fallback recommendations")
            random_sample = food_df.sample(min(len(food_df), num_recommendations))
            return {
                "user_id": user_id,
                "recommendations": random_sample.to_dict(orient="records"),
                "count": len(random_sample),
                "requested_count": num_recommendations
            }

        return {
            "user_id": user_id,
            "recommendations": recommendations,
            "count": len(recommendations),
            "requested_count": num_recommendations
        }

    except Exception as e:
        logger.error(f"Recommendation error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error generating recommendations: {str(e)}")