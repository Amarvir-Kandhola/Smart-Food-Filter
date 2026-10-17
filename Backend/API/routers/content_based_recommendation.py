from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database

from database.mongo import INTERACTIONS, get_mongo_db
from dependencies.auth import authorize_user
from models.postgres_models import User
from services.interactions import POSITIVE_TYPES, InteractionType
from services.recommendations import get_preferences, response, suitable_cards
from services.tfidf import get_tfidf_index

router = APIRouter()

# Weight of viewed products in the user's taste profile, relative to liked/favourited ones
VIEWED_WEIGHT = 0.5
MAX_CANDIDATES = 2000


@router.get("/user_recommendations/{user_id}")
def recommend_for_user(
    num_recommendations: int = Query(5, gt=0, le=100),
    user: User = Depends(authorize_user),
    db: Database = Depends(get_mongo_db),
):
    """Products whose text is similar to what the user liked, favourited and viewed."""
    index = get_tfidf_index()

    positive, viewed, interacted = set(), set(), set()
    for doc in db[INTERACTIONS].find({"user_id": user.id}, {"_id": 0, "product_id": 1, "interaction_type": 1}):
        interacted.add(doc["product_id"])
        if doc["interaction_type"] in POSITIVE_TYPES:
            positive.add(doc["product_id"])
        elif doc["interaction_type"] == InteractionType.viewed.value:
            viewed.add(doc["product_id"])

    if not interacted:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No interactions yet. Like or view some foods first.")

    positive_rows = index.indices(positive)
    viewed_rows = index.indices(viewed - positive)
    if not positive_rows and not viewed_rows:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST, "None of the foods you interacted with are in the TF-IDF dataset."
        )

    if positive_rows:
        scores = index.scores_for(positive_rows)
        if viewed_rows:
            scores = scores + VIEWED_WEIGHT * index.scores_for(viewed_rows)
    else:
        scores = index.scores_for(viewed_rows)

    exclude = set(index.indices(interacted))
    top = index.top(scores, min(num_recommendations * 20, MAX_CANDIDATES), exclude=exclude)
    ranked = [(index.product_ids[i], scores[i]) for i in top]

    recommendations = suitable_cards(db, ranked, get_preferences(db, user.id), num_recommendations)
    return response(user.id, recommendations, num_recommendations)
