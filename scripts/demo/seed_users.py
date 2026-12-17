"""Create demo users and interactions, then train the SVD model.

Signs up 30 synthetic users plus the "alex" account used in the video (vegetarian, peanut allergy,
dislikes mushrooms), gives them interactions with scripts/generate_interactions.py and trains
ml_models/train_svd_model.py. Run from Backend/API inside the demo backend container, with the API up:
    python /repo/scripts/demo/seed_users.py
"""
import random
import sys
from pathlib import Path

import requests

sys.path.insert(0, str(Path.cwd()))
from database.mongo import INTERACTIONS, PRODUCTS, get_mongo_db  # noqa: E402
from ml_models.train_svd_model import train_svd_model  # noqa: E402
from scripts.generate_interactions import main as generate_interactions  # noqa: E402

API = "http://127.0.0.1:8000/api/v1"
PASSWORD = "demo-password"
DEMO_USER = "alex"
DEMO_PREFERENCES = {"dietary_restrictions": ["vegetarian"], "allergens": ["peanuts"], "disliked_ingredients": ["mushrooms"]}
DEMO_LIKES = ["KitKat", "Twix", "Dairy Milk", "Digestive", "Oreo"]


def signup_and_login(username: str) -> tuple[int, str]:
    requests.post(f"{API}/auth/signup/", json={"username": username, "password": PASSWORD}, timeout=30)
    response = requests.post(f"{API}/auth/login/", json={"username": username, "password": PASSWORD}, timeout=30)
    response.raise_for_status()
    data = response.json()
    return data["user"]["id"], data["access_token"]


def main() -> None:
    random.seed(7)
    db = get_mongo_db()

    for number in range(1, 31):
        signup_and_login(f"shopper{number:02d}")

    user_id, token = signup_and_login(DEMO_USER)
    headers = {"Authorization": f"Bearer {token}"}
    requests.put(f"{API}/users/{user_id}/preferences", json=DEMO_PREFERENCES, headers=headers, timeout=30).raise_for_status()

    generate_interactions()

    # A few likes on well-known products so "Similar to your likes" has an obvious theme on screen
    db[INTERACTIONS].delete_many({"user_id": user_id, "interaction_type": "disliked"})
    for name in DEMO_LIKES:
        product = db[PRODUCTS].find_one({"product_name": {"$regex": f"^{name}", "$options": "i"},
                                         "allergens_tags": {"$ne": "en:peanuts"}})
        if product and not db[INTERACTIONS].find_one({"user_id": user_id, "product_id": product["product_id"],
                                                      "interaction_type": "liked"}):
            requests.post(f"{API}/interactions/", headers=headers, timeout=30,
                          json={"product_id": product["product_id"], "interaction_type": "liked"}).raise_for_status()
            print(f"alex likes {product['product_name']}")

    print(train_svd_model(db))


if __name__ == "__main__":
    main()
