from pathlib import Path

import cv2
import mongomock
import numpy as np
import pytest
from pymongo import MongoClient

from config import settings
from database.mongo import INTERACTIONS, USERS, get_mongo_db
from services.dietary import check_product
from tests import fixtures as f

IMAGES = Path(__file__).resolve().parents[1] / "utils" / "test_images"


def upload(client, path: Path):
    with open(path, "rb") as image:
        return client.post("/api/v1/barcode/scan", files={"file": (path.name, image, "image/png")})


# --- Barcode scanning ---------------------------------------------------------------------


def test_scan_finds_product(client, products):
    response = upload(client, IMAGES / "Working Images" / "KitKat.png")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["barcode"] == "6009188002213"
    assert body["product_details"]["product_name"] == "KitKat 4 Finger"


def test_scan_matches_barcodes_stored_without_leading_zeros(client, products):
    body = upload(client, IMAGES / "Working Images" / "Lindt Caramel Truffles.jpg").json()
    assert body["barcode"] == "0009542016159"
    assert body["product_details"]["product_id"] == "9542016159"


def test_scan_reads_webp(client, products):
    response = upload(client, IMAGES / "Working Images" / "M&M's Peanut Butter.webp")
    assert response.status_code == 404  # read fine, just not in the fixture products
    assert "0040000579816" in response.json()["detail"]


def test_scan_errors(client, products):
    not_image = client.post("/api/v1/barcode/scan", files={"file": ("notes.txt", b"hello", "text/plain")})
    assert not_image.status_code == 400
    _, blank_png = cv2.imencode(".png", np.full((200, 200, 3), 255, dtype=np.uint8))
    blank = client.post("/api/v1/barcode/scan", files={"file": ("blank.png", blank_png.tobytes(), "image/png")})
    assert blank.status_code == 400
    assert blank.json()["detail"] == "No barcode detected."


# --- Health -----------------------------------------------------------------------------


def test_health_ok(client, products):
    body = client.get("/api/v1/health/").json()
    assert body["status"] == "OK"
    assert body["services"]["postgres"] == "ok" and body["services"]["mongo"] == "ok"
    assert body["services"]["tfidf"] == "missing" and body["services"]["chatbot"] == "missing"


def test_health_and_api_report_mongo_down(client):
    from main import app

    unreachable = MongoClient("mongodb://127.0.0.1:1", serverSelectionTimeoutMS=200)["x"]
    app.dependency_overrides[get_mongo_db] = lambda: unreachable
    health = client.get("/api/v1/health/")
    assert health.status_code == 503
    assert health.json()["services"]["mongo"].startswith("error")

    browse = client.get("/api/v1/browse/foods/")
    assert browse.status_code == 503
    assert "MongoDB is unavailable" in browse.json()["detail"]


def test_errors_keep_cors_headers(client):
    response = client.get("/api/v1/foods/123", headers={"Origin": "http://localhost:5173"})
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


# --- Chatbot ---------------------------------------------------------------------------------


def test_chatbot_without_model(client):
    response = client.post("/api/v1/chatbot/ask", json={"message": "Hi"})
    assert response.status_code == 503
    assert settings.chatbot_model_name in response.json()["detail"]
    assert client.post("/api/v1/chatbot/ask", json={"message": ""}).status_code == 422


# --- Scripts ----------------------------------------------------------------------------------


def test_generate_interactions_respects_preferences(monkeypatch, products, mongo_db):
    from scripts import generate_interactions

    monkeypatch.setattr(generate_interactions, "get_mongo_db", lambda: mongo_db)
    monkeypatch.setattr(generate_interactions, "TARGET_INTERACTIONS_PER_USER", 5)
    preferences = {"dietary_restrictions": ["vegan"], "allergens": [], "disliked_ingredients": []}
    mongo_db[USERS].insert_many([{"user_id": 1, "preferences": preferences}, {"user_id": 2}])

    generate_interactions.main()

    by_id = {p["product_id"]: p for p in products}
    vegan_docs = list(mongo_db[INTERACTIONS].find({"user_id": 1}))
    assert len(vegan_docs) == 5
    assert all("product_id" in doc and "food_id" not in doc for doc in vegan_docs)
    assert all(check_product(by_id[doc["product_id"]], preferences).is_suitable for doc in vegan_docs)
    assert mongo_db[USERS].find_one({"user_id": 2})["preferences"]  # random preferences given

    generate_interactions.main()  # already at the target, so nothing more is added
    assert mongo_db[INTERACTIONS].count_documents({"user_id": 1}) == 5


def test_preprocess_and_vectorise(monkeypatch, products, mongo_db):
    import pandas as pd
    from scipy.sparse import load_npz

    from utils import generate_tfidf_vectors, preprocess_food_data

    monkeypatch.setattr(preprocess_food_data, "get_mongo_db", lambda: mongo_db)
    preprocess_food_data.main()
    generate_tfidf_vectors.main()

    frame = pd.read_csv(settings.data_dir / "food_text_data.csv", dtype=str, keep_default_na=False)
    assert frame["food_id"].tolist() == [p["product_id"] for p in products]
    assert "en:peanut" in frame.set_index("food_id").loc[f.PEANUT_BUTTER["product_id"], "text"]
    assert load_npz(settings.data_dir / "tfidf_vectors.npz").shape[0] == len(products)


@pytest.mark.parametrize("module", ["scripts.generate_interactions", "utils.preprocess_food_data",
                                    "utils.generate_tfidf_vectors", "ml_models.train_svd_model"])
def test_scripts_import_cleanly(module):
    __import__(module)


def test_mongomock_is_used(mongo_db):
    assert isinstance(mongo_db.client, mongomock.MongoClient)
