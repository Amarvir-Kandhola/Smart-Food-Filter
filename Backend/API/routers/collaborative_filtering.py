import numpy as np
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database
from scipy.sparse import csr_matrix
from sklearn.metrics.pairwise import cosine_similarity

from database.mongo import INTERACTIONS, get_mongo_db
from dependencies.auth import authorize_user
from models.postgres_models import User
from services.interactions import ratings_frame
from services.recommendations import get_preferences, response, suitable_cards

router = APIRouter()

MAX_CANDIDATES = 1000


def collaborative_scores(ratings, user_id: int) -> list[tuple[str, float]]:
    """Rank products the user hasn't seen by how much similar users liked them.

    Users are compared by cosine similarity of their rating vectors. A product's score is
    the best (rating x similarity) among similar users who rated it positively.
    """
    users = ratings["user_id"].astype("category")
    products = ratings["product_id"].astype("category")
    user_index = {uid: i for i, uid in enumerate(users.cat.categories)}
    if user_id not in user_index:
        return []

    matrix = csr_matrix(
        (ratings["score"].to_numpy(dtype=float), (users.cat.codes.to_numpy(), products.cat.codes.to_numpy())),
        shape=(len(user_index), len(products.cat.categories)),
    )
    target = user_index[user_id]
    similarity = cosine_similarity(matrix[target], matrix).ravel()
    similarity[target] = 0

    neighbours = np.flatnonzero(similarity > 0)
    if neighbours.size == 0:
        return []

    weighted = matrix[neighbours].multiply(similarity[neighbours][:, None]).tocsc()
    positive = weighted.maximum(0)
    best = np.asarray(positive.max(axis=0).todense()).ravel()
    best[matrix[target].indices] = 0  # skip products the user already interacted with

    order = np.argsort(-best, kind="stable")
    product_ids = products.cat.categories
    return [(product_ids[i], float(best[i])) for i in order if best[i] > 0][:MAX_CANDIDATES]


@router.get("/recommend/{user_id}")
def get_recommendations(
    top_n: int = Query(5, gt=0, le=100, description="Number of recommendations"),
    user: User = Depends(authorize_user),
    db: Database = Depends(get_mongo_db),
):
    """Collaborative filtering: foods liked by users who interact like you."""
    interactions = list(
        db[INTERACTIONS].find({}, {"_id": 0, "user_id": 1, "product_id": 1, "interaction_type": 1})
    )
    ratings = ratings_frame(interactions)
    if not (ratings["user_id"] == user.id).any():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No interactions yet. Like or view some foods first.")

    ranked = collaborative_scores(ratings, user.id)
    recommendations = suitable_cards(db, ranked, get_preferences(db, user.id), top_n)
    return response(user.id, recommendations, top_n)
