import pickle
import os
import numpy as np
import pandas as pd
from scipy.sparse import load_npz
from sklearn.metrics.pairwise import cosine_similarity
from fastapi import APIRouter, HTTPException

# Load saved TF-IDF vectorizer and matrix
tfidf_vectorizer_path = "utils/tfidf_vectorizer.pkl"
tfidf_matrix_path = "utils/tfidf_vectors.npz"
food_data_path = "utils/food_text_data.csv"

if not os.path.exists(tfidf_vectorizer_path) or not os.path.exists(tfidf_matrix_path) or not os.path.exists(food_data_path):
    raise FileNotFoundError("Required files not found. Ensure TF-IDF data and food dataset exist.")

with open(tfidf_vectorizer_path, "rb") as f:
    vectorizer = pickle.load(f)

tfidf_matrix = load_npz(tfidf_matrix_path)
food_df = pd.read_csv(food_data_path)

# Ensure the food_id column exists
if "food_id" not in food_df.columns:
    raise ValueError("The 'food_id' column is missing in the food dataset.")

# Pre-compute mapping from food_id to index for faster lookups
food_id_to_index = {food_id: idx for idx, food_id in enumerate(food_df["food_id"])}

# Ensure product_name is included in the dataset
if "product_name" not in food_df.columns:
    raise ValueError("The 'product_name' column is missing in the food dataset. Ensure it is included in food_text_data.csv.")

# Initialize FastAPI router
router = APIRouter()

@router.get("/{food_id}")
def recommend_foods(food_id: str, num_recommendations: int = 5):
    """
    Recommend similar foods based on a given food ID using TF-IDF and cosine similarity.
    Args:
        food_id (str): The ID of the food to base recommendations on.
        num_recommendations (int, optional): Number of recommendations to return. Defaults to 5.
    Returns:
        List of recommended food items.
    """
    # Check if food_id exists using the pre-computed mapping
    if food_id not in food_id_to_index:
        raise HTTPException(status_code=404, detail="Food ID not found in dataset.")
    
    # Get the index directly from the mapping
    food_idx = food_id_to_index[food_id]
    
    # Extract the vector for the query food (faster than passing the whole matrix)
    query_vector = tfidf_matrix[food_idx]
    
    # Compute cosine similarity with all other foods - using optimized calculation
    similarities = cosine_similarity(query_vector, tfidf_matrix).flatten()
    
    # Use numpy's argpartition for faster top-N selection (avoids full sort)
    # Get indices of top N+1 items then remove the first one (the item itself)
    similar_indices = np.argpartition(similarities, -(num_recommendations + 1))[-(num_recommendations + 1):]
    
    # Sort just these top indices by similarity score in descending order
    similar_indices = similar_indices[np.argsort(-similarities[similar_indices])]
    
    # Remove the input item itself (should be the first one after sorting)
    if similar_indices[0] == food_idx:
        similar_indices = similar_indices[1:]
    else:
        similar_indices = similar_indices[:num_recommendations]
    
    # Fetch recommendations using iloc for faster indexing
    recommendations = food_df.iloc[similar_indices][["food_id", "product_name", "text"]].to_dict(orient="records")
    
    return {"food_id": food_id, "recommendations": recommendations}