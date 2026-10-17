from fastapi import APIRouter, Depends, Query
from pymongo.database import Database

from database.mongo import PRODUCTS, get_mongo_db
from services.products import CARD_FIELDS, to_card

router = APIRouter()


@router.get("/foods/")
def browse_foods(
    limit: int = Query(12, gt=0, le=100, description="Number of products to return"),
    skip: int = Query(0, ge=0, description="Number of products to skip"),
    db: Database = Depends(get_mongo_db),
):
    """Page through the product database."""
    docs = list(db[PRODUCTS].find({}, CARD_FIELDS).skip(skip).limit(limit + 1))
    products = [to_card(doc) for doc in docs[:limit]]
    return {"count": len(products), "products": products, "has_more": len(docs) > limit}
