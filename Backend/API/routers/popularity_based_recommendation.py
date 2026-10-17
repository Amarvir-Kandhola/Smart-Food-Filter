from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from database.mongo import INTERACTIONS, get_mongo_db
from dependencies.auth import authorize_user
from models.postgres_models import User
from services.interactions import INTERACTION_SCORES, InteractionType
from services.recommendations import get_preferences, response, suitable_cards

router = APIRouter()

MAX_CANDIDATES = 1000


@router.get("/popular_recommendations/{user_id}")
def recommend_popular_foods(
    num_recommendations: int = Query(5, gt=0, le=100),
    user: User = Depends(authorize_user),
    db: Database = Depends(get_mongo_db),
):
    """Products with the highest weighted interaction score across all users.

    Favourites count most, then likes, then views; dislikes count against a product.
    Products the user disliked or that break their preferences are left out.
    """
    score_by_type = {
        "$switch": {
            "branches": [
                {"case": {"$eq": ["$interaction_type", interaction]}, "then": score}
                for interaction, score in INTERACTION_SCORES.items()
            ],
            "default": 0,
        }
    }
    pipeline = [
        {"$group": {"_id": "$product_id", "popularity": {"$sum": score_by_type}}},
        {"$match": {"popularity": {"$gt": 0}}},
        {"$sort": {"popularity": -1, "_id": 1}},
        {"$limit": min(num_recommendations * 20, MAX_CANDIDATES)},
    ]
    disliked = set(
        db[INTERACTIONS].distinct(
            "product_id", {"user_id": user.id, "interaction_type": InteractionType.disliked.value}
        )
    )
    ranked = [
        (doc["_id"], doc["popularity"])
        for doc in db[INTERACTIONS].aggregate(pipeline)
        if doc["_id"] not in disliked
    ]

    recommendations = suitable_cards(
        db, ranked, get_preferences(db, user.id), num_recommendations, score_key="popularity_score"
    )
    return response(user.id, recommendations, num_recommendations)
