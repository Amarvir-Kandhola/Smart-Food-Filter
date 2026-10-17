from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from pymongo.database import Database

from database.mongo import INTERACTIONS, get_mongo_db
from dependencies.auth import authorize_user, get_current_user
from models.postgres_models import User
from services.interactions import InteractionType
from services.products import find_product, to_card

router = APIRouter()

# Liking a product removes a dislike and vice versa
OPPOSITES = {
    InteractionType.liked.value: InteractionType.disliked.value,
    InteractionType.disliked.value: InteractionType.liked.value,
}


class InteractionRequest(BaseModel):
    product_id: str
    interaction_type: InteractionType


def product_state(db: Database, user_id: int, product_id: str) -> dict[str, bool]:
    """Which interaction types the user currently has for one product."""
    active = set(db[INTERACTIONS].distinct("interaction_type", {"user_id": user_id, "product_id": product_id}))
    return {interaction.value: interaction.value in active for interaction in InteractionType}


@router.post("/")
def log_interaction(
    request: InteractionRequest,
    current_user: User = Depends(get_current_user),
    db: Database = Depends(get_mongo_db),
):
    """Record an interaction for the logged-in user.

    "viewed" is recorded once per product and its timestamp refreshed on later views.
    The other types toggle: sending the same type again removes it.
    """
    product = find_product(db, request.product_id, {"_id": 0, "product_id": 1, "product_name": 1})
    if not product:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Food product '{request.product_id}' not found.")

    product_id = product["product_id"]
    interaction_type = request.interaction_type.value
    key = {"user_id": current_user.id, "product_id": product_id, "interaction_type": interaction_type}
    now = datetime.now(timezone.utc)

    if interaction_type == InteractionType.viewed.value:
        db[INTERACTIONS].update_one(
            key,
            {"$set": {"timestamp": now, "product_name": to_card(product)["product_name"]}},
            upsert=True,
        )
        active = True
    elif db[INTERACTIONS].delete_many(key).deleted_count:
        active = False
    else:
        if interaction_type in OPPOSITES:
            db[INTERACTIONS].delete_many({**key, "interaction_type": OPPOSITES[interaction_type]})
        db[INTERACTIONS].insert_one({**key, "product_name": to_card(product)["product_name"], "timestamp": now})
        active = True

    verb = "logged" if active else "removed"
    return {
        "message": f"{interaction_type} interaction {verb}",
        "product_id": product_id,
        "interaction_type": interaction_type,
        "active": active,
        "state": product_state(db, current_user.id, product_id),
    }


@router.delete("/{interaction_id}")
def delete_interaction(
    interaction_id: str,
    current_user: User = Depends(get_current_user),
    db: Database = Depends(get_mongo_db),
):
    """Delete one of the logged-in user's interactions."""
    try:
        object_id = ObjectId(interaction_id)
    except InvalidId:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid interaction ID")

    result = db[INTERACTIONS].delete_one({"_id": object_id, "user_id": current_user.id})
    if result.deleted_count == 0:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Interaction not found")
    return {"message": "Interaction deleted successfully"}


@router.get("/{user_id}")
def get_user_interactions(user: User = Depends(authorize_user), db: Database = Depends(get_mongo_db)):
    """All of a user's interactions, newest first, with a count per type."""
    interactions = []
    for doc in db[INTERACTIONS].find({"user_id": user.id}).sort("timestamp", -1):
        doc["_id"] = str(doc["_id"])
        interactions.append(doc)

    counts = {interaction.value: 0 for interaction in InteractionType}
    for doc in interactions:
        if doc.get("interaction_type") in counts:
            counts[doc["interaction_type"]] += 1

    return {
        "user_id": user.id,
        "total_interactions": len(interactions),
        "interaction_counts": counts,
        "interactions": interactions,
    }
