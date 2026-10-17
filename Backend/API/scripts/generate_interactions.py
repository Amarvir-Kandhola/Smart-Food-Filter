"""Give every user random preferences (if they have none) and ~50 synthetic interactions.

Interactions only use products that suit the user's preferences, so the recommenders have
realistic data to learn from. Run from Backend/API:  python -m scripts.generate_interactions
"""
import logging
import random
from datetime import datetime, timezone

from database.mongo import INTERACTIONS, PRODUCTS, USERS, get_mongo_db
from services.dietary import COMMON_ALLERGENS, DIETARY_RESTRICTIONS, check_product, normalize_preferences
from services.products import CARD_AND_CHECK_FIELDS

logger = logging.getLogger(__name__)

DISLIKED_INGREDIENTS = ["mushrooms", "olives", "cilantro", "anchovies", "brussels sprouts", "onion"]
INTERACTION_TYPES = ["viewed", "liked", "disliked", "added_to_favorites"]
INTERACTION_WEIGHTS = [0.5, 0.3, 0.1, 0.1]
TARGET_INTERACTIONS_PER_USER = 50


def random_preferences() -> dict:
    return {
        "dietary_restrictions": random.sample(DIETARY_RESTRICTIONS, k=random.randint(0, 2)),
        "allergens": random.sample(COMMON_ALLERGENS, k=random.randint(0, 3)),
        "disliked_ingredients": random.sample(DISLIKED_INGREDIENTS, k=random.randint(0, 3)),
    }


def generate_for_user(db, user_id: int, preferences: dict) -> int:
    needed = TARGET_INTERACTIONS_PER_USER - db[INTERACTIONS].count_documents({"user_id": user_id})
    if needed <= 0:
        logger.info("User %s already has enough interactions", user_id)
        return 0

    already = set(db[INTERACTIONS].distinct("product_id", {"user_id": user_id}))
    suitable: dict[str, dict] = {}
    for _ in range(5):  # a few rounds of sampling in case strict preferences filter most products out
        sample = db[PRODUCTS].aggregate([{"$sample": {"size": needed * 4}}, {"$project": CARD_AND_CHECK_FIELDS}])
        for product in sample:
            product_id = product.get("product_id")
            if product_id and product_id not in already and check_product(product, preferences).is_suitable:
                suitable[product_id] = product
        if len(suitable) >= needed:
            break

    chosen = random.sample(list(suitable.values()), min(needed, len(suitable)))
    now = datetime.now(timezone.utc)
    interactions = [
        {
            "user_id": user_id,
            "product_id": product["product_id"],
            "product_name": product.get("product_name") or "Unknown product",
            "interaction_type": random.choices(INTERACTION_TYPES, INTERACTION_WEIGHTS)[0],
            "timestamp": now,
        }
        for product in chosen
    ]
    if interactions:
        db[INTERACTIONS].insert_many(interactions, ordered=False)
    logger.info("Added %d interactions for user %s", len(interactions), user_id)
    return len(interactions)


def main() -> None:
    db = get_mongo_db()
    users = list(db[USERS].find({}, {"user_id": 1, "preferences": 1}))
    logger.info("Found %d users", len(users))

    total = 0
    for user in users:
        preferences = normalize_preferences(user.get("preferences"))
        if not any(preferences.values()):
            preferences = random_preferences()
            db[USERS].update_one(
                {"_id": user["_id"]},
                {"$set": {"preferences": preferences, "updated_at": datetime.now(timezone.utc)}},
            )
            logger.info("Gave user %s random preferences", user["user_id"])
        total += generate_for_user(db, user["user_id"], preferences)

    logger.info("Generated %d interactions in total", total)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    main()
