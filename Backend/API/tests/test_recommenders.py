from datetime import datetime, timezone

import pytest

from config import settings
from database.mongo import INTERACTIONS
from ml_models.train_svd_model import train_svd_model
from services.interactions import ratings_frame
from tests import fixtures as f
from tests.conftest import interact, set_preferences

RECS = "/api/v1/recommendations"


def ids(body):
    return [item["product_id"] for item in body["recommendations"]]


# --- Similar foods (TF-IDF) --------------------------------------------------------------


def test_similar_foods(client, tfidf_files):
    body = client.get(f"/api/v1/recommend/{f.CRISPS['product_id']}", params={"num_recommendations": 3}).json()
    assert body["food_id"] == f.CRISPS["product_id"]
    assert f.CRISPS["product_id"] not in ids(body)
    assert ids(body)[0] == f.PRAWN_CRISPS["product_id"]  # shares potato, sunflower oil and "crisps"
    scores = [item["similarity"] for item in body["recommendations"]]
    assert scores == sorted(scores, reverse=True)
    assert body["recommendations"][0]["product_name"] == "Prawn Cocktail Crisps"


def test_similar_foods_unknown_product_and_missing_files(client, products):
    response = client.get("/api/v1/recommend/123")
    assert response.status_code == 503  # no TF-IDF files generated
    assert "README step 5" in response.json()["detail"]


def test_similar_foods_with_leading_zero_barcodes(client, tfidf_files):
    # Read as numbers, barcodes lose their leading zeros and never match (an old bug)
    body = client.get(f"/api/v1/recommend/{f.LINDT['product_id']}").json()
    assert ids(body)
    assert client.get("/api/v1/recommend/does-not-exist").status_code == 404


# --- Content-based --------------------------------------------------------------------------


def test_content_based_uses_every_liked_product(client, register, tfidf_files):
    user_id, headers = register("alice")
    interact(client, headers, f.CRISPS["product_id"], "liked")
    interact(client, headers, f.WHOLE_MILK["product_id"], "added_to_favorites")
    body = client.get(f"{RECS}/user_recommendations/{user_id}", params={"num_recommendations": 4},
                      headers=headers).json()
    top = ids(body)
    # Neighbours of both liked products appear, not just of the first one (an old bug)
    assert f.PRAWN_CRISPS["product_id"] in top  # like the crisps
    milky = {f.CHOC_SPREAD["product_id"], f.LINDT["product_id"], f.KITKAT["product_id"]}
    assert milky & set(top)  # like the milk
    assert f.CRISPS["product_id"] not in top and f.WHOLE_MILK["product_id"] not in top


def test_content_based_respects_preferences(client, register, tfidf_files):
    user_id, headers = register("alice")
    set_preferences(client, user_id, headers, allergens=["shellfish"])
    interact(client, headers, f.CRISPS["product_id"], "liked")
    body = client.get(f"{RECS}/user_recommendations/{user_id}", params={"num_recommendations": 20},
                      headers=headers).json()
    assert f.PRAWN_CRISPS["product_id"] not in ids(body)


def test_content_based_without_interactions(client, register, tfidf_files):
    user_id, headers = register("alice")
    response = client.get(f"{RECS}/user_recommendations/{user_id}", headers=headers)
    assert response.status_code == 400


# --- Popularity --------------------------------------------------------------------------------


def test_popularity_orders_by_weighted_score(client, register, products):
    users = [register(name) for name in ("alice", "bob", "carol")]
    for _, headers in users:
        interact(client, headers, f.TOFU["product_id"], "added_to_favorites")  # 5 each
        interact(client, headers, f.CRISPS["product_id"], "liked")  # 3 each
    interact(client, users[0][1], f.BREAD["product_id"], "viewed")  # 1
    interact(client, users[1][1], f.KITKAT["product_id"], "disliked")  # -2, never recommended

    user_id, headers = register("dave")
    body = client.get(f"{RECS}/popular_recommendations/{user_id}", headers=headers).json()
    assert ids(body) == [f.TOFU["product_id"], f.CRISPS["product_id"], f.BREAD["product_id"]]
    assert [item["popularity_score"] for item in body["recommendations"]] == [15, 9, 1]


def test_popularity_skips_own_dislikes_and_unsuitable(client, register, products):
    _, alice = register("alice")
    interact(client, alice, f.TOFU["product_id"], "liked")
    interact(client, alice, f.CRISPS["product_id"], "liked")
    interact(client, alice, f.BREAD["product_id"], "liked")

    user_id, headers = register("bob")
    set_preferences(client, user_id, headers, allergens=["soy"])
    interact(client, headers, f.BREAD["product_id"], "disliked")
    body = client.get(f"{RECS}/popular_recommendations/{user_id}", headers=headers).json()
    assert ids(body) == [f.CRISPS["product_id"]]


# --- Collaborative filtering -------------------------------------------------------------


def test_collaborative_recommends_what_similar_users_liked(client, register, products):
    _, alice = register("alice")
    _, bob = register("bob")
    for product in (f.TOFU, f.OAT_MILK, f.APPLE_JUICE):
        interact(client, alice, product["product_id"], "liked")
    for product in (f.TOFU, f.OAT_MILK):
        interact(client, bob, product["product_id"], "liked")
    interact(client, bob, f.KITKAT["product_id"], "disliked")

    user_id, headers = register("carol")
    interact(client, headers, f.TOFU["product_id"], "liked")
    body = client.get(f"{RECS}/recommend/{user_id}", params={"top_n": 5}, headers=headers).json()
    assert f.TOFU["product_id"] not in ids(body)  # already liked
    assert f.KITKAT["product_id"] not in ids(body)  # only disliked by neighbours
    assert set(ids(body)) == {f.OAT_MILK["product_id"], f.APPLE_JUICE["product_id"]}
    assert ids(body)[0] == f.OAT_MILK["product_id"]  # liked by both neighbours


def test_collaborative_requires_interactions(client, register, products):
    user_id, headers = register("alice")
    assert client.get(f"{RECS}/recommend/{user_id}", headers=headers).status_code == 400


def test_ratings_frame_keeps_the_strongest_signal():
    interactions = [
        {"user_id": 1, "product_id": "a", "interaction_type": "viewed"},
        {"user_id": 1, "product_id": "a", "interaction_type": "added_to_favorites"},
        {"user_id": 1, "product_id": "b", "interaction_type": "viewed"},
        {"user_id": 1, "product_id": "b", "interaction_type": "disliked"},
        {"user_id": 1, "product_id": "c", "interaction_type": "unknown"},
    ]
    frame = ratings_frame(interactions).set_index("product_id")["score"].to_dict()
    assert frame == {"a": 5, "b": -2}


# --- SVD -----------------------------------------------------------------------------------


def seed_interactions(mongo_db, user_ids, product_ids):
    now = datetime.now(timezone.utc)
    docs = []
    for i, user_id in enumerate(user_ids):
        for j, product_id in enumerate(product_ids):
            if (i + j) % 3:
                kind = "liked" if (i * j) % 2 else "viewed"
                docs.append({"user_id": user_id, "product_id": product_id, "interaction_type": kind, "timestamp": now})
    mongo_db[INTERACTIONS].insert_many(docs)


def test_svd_needs_a_trained_model(client, register, products):
    user_id, headers = register("alice")
    response = client.get(f"{RECS}/ML_recommend/{user_id}", headers=headers)
    assert response.status_code == 503


def test_train_and_recommend_with_svd(client, register, products, mongo_db):
    user_id, headers = register("alice")
    others = [100 + i for i in range(8)]
    product_ids = [p["product_id"] for p in products]
    seed_interactions(mongo_db, others, product_ids)
    interact(client, headers, f.TOFU["product_id"], "liked")

    trained = client.post(f"{RECS}/train-svd-model", headers=headers)
    assert trained.status_code == 200, trained.text
    assert trained.json()["users"] == len(others) + 1
    assert settings.svd_model_path.exists()

    body = client.get(f"{RECS}/ML_recommend/{user_id}", params={"num_recommendations": 5}, headers=headers).json()
    assert 0 < body["count"] <= 5
    assert f.TOFU["product_id"] not in ids(body)
    ratings = [item["predicted_rating"] for item in body["recommendations"]]
    assert ratings == sorted(ratings, reverse=True) and min(ratings) > 0


def test_svd_reports_users_newer_than_the_model(client, register, products, mongo_db):
    seed_interactions(mongo_db, [100 + i for i in range(6)], [p["product_id"] for p in products])
    train_svd_model(mongo_db)
    user_id, headers = register("alice")
    interact(client, headers, f.TOFU["product_id"], "liked")
    response = client.get(f"{RECS}/ML_recommend/{user_id}", headers=headers)
    assert response.status_code == 400
    assert "Retrain" in response.json()["detail"]


def test_training_needs_enough_data(client, register, products):
    _, headers = register("alice")
    response = client.post(f"{RECS}/train-svd-model", headers=headers)
    assert response.status_code == 400
    assert client.post(f"{RECS}/train-svd-model").status_code == 401


@pytest.mark.parametrize("path", ["user_recommendations", "popular_recommendations", "recommend", "ML_recommend"])
def test_recommenders_require_login(client, path):
    assert client.get(f"{RECS}/{path}/1").status_code == 401
