from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database

from database.mongo import get_mongo_db
from services.products import CARD_FIELDS, fetch_products, to_card
from services.tfidf import get_tfidf_index

router = APIRouter()


@router.get("/{food_id}")
def recommend_similar_foods(
    food_id: str,
    num_recommendations: int = Query(5, gt=0, le=100),
    db: Database = Depends(get_mongo_db),
):
    """Products most similar to food_id, by TF-IDF cosine similarity of their text."""
    index = get_tfidf_index()
    if food_id not in index:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Food ID not found in the TF-IDF dataset.")

    source = index.index_of[food_id]
    scores = index.scores_for([source])
    top = index.top(scores, num_recommendations, exclude={source})
    product_ids = [index.product_ids[i] for i in top]
    products = {doc["product_id"]: doc for doc in fetch_products(db, product_ids, CARD_FIELDS)}

    recommendations = []
    for i in top:
        product_id = index.product_ids[i]
        card = to_card(products.get(product_id) or {"product_id": product_id, "product_name": index.product_names[i]})
        recommendations.append({**card, "food_id": product_id, "similarity": round(float(scores[i]), 4)})

    return {"food_id": food_id, "recommendations": recommendations}
