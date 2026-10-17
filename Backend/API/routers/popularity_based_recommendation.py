import pymongo
import logging
from fastapi import APIRouter, HTTPException, Query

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

@router.get("/popular_recommendations/{user_id}")
def recommend_popular_foods(
    user_id: int,
    num_recommendations: int = Query(5, description="Number of recommendations to return", gt=0, le=100)
):
    """
    Generate popularity-based recommendations by counting interactions across all users.
    - Gives higher weight to 'liked' and 'added_to_favorites'
    - Considers 'viewed' but with less weight
    - Excludes disliked foods and ingredients based on user preferences
    - Returns between 1 and 100 recommendations based on num_recommendations parameter
    """
    try:
        logger.info(f"Fetching {num_recommendations} popular recommendations for user {user_id}")

        # Fetch user preferences
        user = users_collection.find_one({"user_id": user_id}, {"_id": 0, "preferences": 1})
        if not user or "preferences" not in user:
            raise HTTPException(status_code=404, detail="User preferences not found.")

        preferences = user["preferences"]
        disliked_ingredients = preferences.get("disliked_ingredients", [])
        allergens = preferences.get("allergens", [])

        # Fetch user's disliked foods
        disliked_foods = set(
            interaction["product_id"] for interaction in interactions_collection.find(
                {"user_id": user_id, "interaction_type": "disliked"},
                {"_id": 0, "product_id": 1}
            )
        )

        # Count interactions for each product with weighted scoring
        pipeline = [
            {"$group": {
                "_id": "$product_id",
                "views": {"$sum": {"$cond": [{"$eq": ["$interaction_type", "viewed"]}, 1, 0]}},
                "likes": {"$sum": {"$cond": [{"$eq": ["$interaction_type", "liked"]}, 3, 0]}},
                "favorites": {"$sum": {"$cond": [{"$eq": ["$interaction_type", "added_to_favorites"]}, 5, 0]}},
                "dislikes": {"$sum": {"$cond": [{"$eq": ["$interaction_type", "disliked"]}, -3, 0]}},
                "total_score": {
                    "$sum": {
                        "$switch": {
                            "branches": [
                                {"case": {"$eq": ["$interaction_type", "viewed"]}, "then": 1},
                                {"case": {"$eq": ["$interaction_type", "liked"]}, "then": 3},
                                {"case": {"$eq": ["$interaction_type", "added_to_favorites"]}, "then": 5},
                                {"case": {"$eq": ["$interaction_type", "disliked"]}, "then": -3}
                            ],
                            "default": 0
                        }
                    }
                }
            }},
            {"$sort": {"total_score": -1}},
            {"$limit": num_recommendations * 3}  # Get extra to filter by preferences
        ]
        
        popular_foods = list(interactions_collection.aggregate(pipeline))

        if not popular_foods:
            raise HTTPException(status_code=404, detail="No popular foods found.")

        # Convert to product_id list while filtering out disliked foods
        popular_product_ids = [food["_id"] for food in popular_foods if food["_id"] not in disliked_foods]

        # Fetch product details
        food_details = list(food_collection.find(
            {"product_id": {"$in": popular_product_ids}},
            {"_id": 0, "product_id": 1, "product_name": 1, "ingredients_text": 1, "allergens_tags": 1}
        ).limit(num_recommendations * 2))  # Limit to reduce DB load

        recommendations = []
        for food in food_details:
            product_id = food["product_id"]
            ingredients = food.get("ingredients_text", "").lower()

            # Skip if contains disliked ingredients or allergens
            if any(excl.lower() in ingredients for excl in disliked_ingredients):
                continue

            if any(allergen.lower() in ingredients for allergen in allergens):
                continue

            # Attach popularity score
            food["popularity_score"] = next((f["total_score"] for f in popular_foods if f["_id"] == product_id), 0)
            recommendations.append(food)

            if len(recommendations) >= num_recommendations:
                break  # Stop when enough recommendations are found

        if not recommendations:
            raise HTTPException(status_code=404, detail="No suitable recommendations found.")

        return {
            "user_id": user_id,
            "recommendations": sorted(recommendations, key=lambda x: x["popularity_score"], reverse=True),
            "count": len(recommendations),
            "requested_count": num_recommendations
        }

    except Exception as e:
        logger.error(f"Error in popularity-based recommendation: {str(e)}")
        raise HTTPException(status_code=500, detail="Error generating recommendations")
