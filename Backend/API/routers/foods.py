import logging
import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database

from database.mongo import PRODUCTS, get_mongo_db
from dependencies.auth import authorize_user
from models.postgres_models import User
from services.dietary import allergen_tags, build_recommendation_filter, check_product
from services.products import (
    CARD_AND_CHECK_FIELDS,
    CARD_FIELDS,
    DETAIL_FIELDS,
    barcode_variants,
    find_product,
    to_card,
    to_detail,
)
from services.recommendations import get_preferences, response

router = APIRouter()
logger = logging.getLogger(__name__)

# Generous, because $sample after a broad $match scans much of the 3.6M-product collection
RECOMMENDATION_QUERY_TIMEOUT_MS = 60_000


def _split(value: str | None) -> list[str]:
    return [item.strip().lower() for item in (value or "").split(",") if item.strip()]


@router.get("/search")
def search_foods(
    name: str | None = Query(None, description="Part of the product name"),
    barcode: str | None = Query(None, description="Exact barcode"),
    ingredients: str | None = Query(None, description="Comma-separated ingredients; matches any"),
    allergens: str | None = Query(None, description="Comma-separated allergens; matches any"),
    limit: int = Query(20, ge=1, le=100),
    skip: int = Query(0, ge=0),
    db: Database = Depends(get_mongo_db),
):
    """Search products by name, barcode, ingredients or allergens."""
    query: dict = {}
    if name and name.strip():
        query["product_name"] = {"$regex": re.escape(name.strip()), "$options": "i"}
    if barcode and barcode.strip():
        query["product_id"] = {"$in": barcode_variants(barcode)}
    if ingredient_list := _split(ingredients):
        query["ingredients_text"] = {"$regex": "|".join(map(re.escape, ingredient_list)), "$options": "i"}
    if allergen_list := _split(allergens):
        query["allergens_tags"] = {"$in": allergen_tags(allergen_list)}

    docs = list(db[PRODUCTS].find(query, CARD_FIELDS).skip(skip).limit(limit + 1))
    return {"products": [to_card(doc) for doc in docs[:limit]], "has_more": len(docs) > limit}


@router.get("/categories")
def list_dietary_categories(db: Database = Depends(get_mongo_db)):
    """All dietary labels (vegan, halal, ...) found on products."""
    return {"dietary_categories": sorted(db[PRODUCTS].distinct("dietary_restrictions_tags"))}


@router.get("/recommendations")
def get_food_recommendations(
    user_id: int = Query(..., description="User to recommend for"),
    top_n: int = Query(10, gt=0, le=100, description="Number of recommendations"),
    user: User = Depends(authorize_user),
    db: Database = Depends(get_mongo_db),
):
    """Random products that suit the user's dietary restrictions, allergens and dislikes."""
    preferences = get_preferences(db, user.id)
    strict_query = build_recommendation_filter(preferences)
    # Products are sampled first and checked in Python, so sample more than needed
    sample_size = min(max(top_n * 5, 50), 500)

    def sample(query: dict) -> list[dict]:
        pipeline = [{"$match": query}, {"$sample": {"size": sample_size}}, {"$project": CARD_AND_CHECK_FIELDS}]
        return list(db[PRODUCTS].aggregate(pipeline, maxTimeMS=RECOMMENDATION_QUERY_TIMEOUT_MS))

    candidates = sample(strict_query)
    if len(candidates) < top_n and preferences["dietary_restrictions"]:
        # Few products carry diet labels, so fall back to excluding allergens only
        logger.info("Few labelled products for user %s; relaxing the query", user.id)
        relaxed_query = {key: value for key, value in strict_query.items() if key == "allergens_tags"}
        seen = {doc.get("product_id") for doc in candidates}
        candidates += [doc for doc in sample(relaxed_query) if doc.get("product_id") not in seen]

    recommendations = []
    for doc in candidates:
        if check_product(doc, preferences).is_suitable:
            recommendations.append(to_card(doc))
            if len(recommendations) == top_n:
                break

    return response(user.id, recommendations, top_n, user_name=user.username)


@router.get("/{food_id}/check")
def check_food_item(
    food_id: str,
    user_id: int = Query(..., description="User whose preferences to check against"),
    user: User = Depends(authorize_user),
    db: Database = Depends(get_mongo_db),
):
    """Check whether a product suits the user's dietary preferences."""
    product = find_product(db, food_id, DETAIL_FIELDS)
    if not product:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Food item not found")

    preferences = get_preferences(db, user.id)
    result = check_product(product, preferences)
    return {
        "food_id": product["product_id"],
        "product_name": to_card(product)["product_name"],
        "is_suitable": result.is_suitable,
        "allergen_violations": result.allergen_violations,
        "restriction_violations": result.restriction_violations,
        "disliked_violations": result.disliked_violations,
        "trace_warnings": result.trace_warnings,
        "preferences": preferences,
    }


@router.get("/{food_id}")
def get_food_item(food_id: str, db: Database = Depends(get_mongo_db)):
    """Product details by barcode."""
    product = find_product(db, food_id, DETAIL_FIELDS)
    if not product:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Food item not found")
    return to_detail(product)
