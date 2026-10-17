"""Interaction types and how strongly each one signals that a user likes a product."""
from enum import Enum

import pandas as pd
from pymongo.database import Database

from database.mongo import INTERACTIONS


class InteractionType(str, Enum):
    viewed = "viewed"
    liked = "liked"
    disliked = "disliked"
    added_to_favorites = "added_to_favorites"


# Implicit rating used by collaborative filtering, SVD and popularity
INTERACTION_SCORES = {
    InteractionType.viewed.value: 1,
    InteractionType.liked.value: 3,
    InteractionType.added_to_favorites.value: 5,
    InteractionType.disliked.value: -2,
}

POSITIVE_TYPES = {InteractionType.liked.value, InteractionType.added_to_favorites.value}


def user_product_ids(db: Database, user_id: int) -> set[str]:
    """Every product the user has interacted with in any way."""
    return {doc["product_id"] for doc in db[INTERACTIONS].find({"user_id": user_id}, {"_id": 0, "product_id": 1})}


def ratings_frame(interactions: list[dict]) -> pd.DataFrame:
    """One implicit rating per (user, product).

    A user can view, like and favourite the same product, so the strongest signal wins:
    any dislike gives a negative rating, otherwise the highest positive score is used.
    """
    columns = ["user_id", "product_id", "score"]
    rows = [
        (doc["user_id"], doc["product_id"], INTERACTION_SCORES[doc["interaction_type"]])
        for doc in interactions
        if doc.get("interaction_type") in INTERACTION_SCORES and doc.get("product_id") is not None
    ]
    if not rows:
        return pd.DataFrame(columns=columns)
    frame = pd.DataFrame(rows, columns=columns)
    grouped = frame.groupby(["user_id", "product_id"])["score"]
    combined = grouped.max().where(grouped.min() >= 0, grouped.min())
    return combined.reset_index()
