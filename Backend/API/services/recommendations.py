"""Helpers shared by the personalised recommenders."""
from pymongo.database import Database

from database.mongo import USERS
from services.dietary import check_product, normalize_preferences
from services.products import CARD_AND_CHECK_FIELDS, fetch_products, to_card


def get_preferences(db: Database, user_id: int) -> dict:
    doc = db[USERS].find_one({"user_id": user_id}, {"_id": 0, "preferences": 1}) or {}
    return normalize_preferences(doc.get("preferences"))


def suitable_cards(
    db: Database,
    ranked: list[tuple[str, float]],
    preferences: dict,
    n: int,
    score_key: str = "score",
) -> list[dict]:
    """Product cards for the best-ranked products that suit the user.

    ranked is (product_id, score) best first. Products are fetched in batches until n
    suitable ones are found, so unsuitable products never crowd out good ones.
    """
    batch_size = max(n * 3, 50)
    results = []
    for start in range(0, len(ranked), batch_size):
        batch = ranked[start:start + batch_size]
        docs = {doc["product_id"]: doc for doc in fetch_products(db, [pid for pid, _ in batch], CARD_AND_CHECK_FIELDS)}
        for product_id, score in batch:
            doc = docs.get(product_id)
            if doc is None or not check_product(doc, preferences).is_suitable:
                continue
            results.append({**to_card(doc), score_key: round(float(score), 4)})
            if len(results) == n:
                return results
    return results


def response(user_id: int, recommendations: list[dict], requested: int, **extra) -> dict:
    return {
        "user_id": user_id,
        "recommendations": recommendations,
        "count": len(recommendations),
        "requested_count": requested,
        **extra,
    }
