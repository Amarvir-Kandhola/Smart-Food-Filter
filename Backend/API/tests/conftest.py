import copy
import os
import sys
from pathlib import Path

API_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(API_DIR))

# Set before the app is imported; .env never overrides variables that are already set
os.environ["POSTGRES_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "test-secret-key-with-at-least-32-bytes!"

import mongomock  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from config import settings  # noqa: E402
from database.mongo import PRODUCTS, get_mongo_db  # noqa: E402
from database.postgres import Base, get_session  # noqa: E402
from main import app  # noqa: E402
from routers import chatbot, ml_model_recommend  # noqa: E402
from services import tfidf  # noqa: E402
from tests.fixtures import PRODUCTS as FIXTURE_PRODUCTS  # noqa: E402


@pytest.fixture(autouse=True)
def fast_password_hashing(monkeypatch):
    import bcrypt

    real_gensalt = bcrypt.gensalt
    monkeypatch.setattr(bcrypt, "gensalt", lambda rounds=4, prefix=b"2b": real_gensalt(4, prefix))


@pytest.fixture(autouse=True)
def isolated_files(tmp_path, monkeypatch):
    """Point every model/data path at an empty temp dir so tests never touch real files."""
    monkeypatch.setattr(settings, "data_dir", tmp_path / "data")
    monkeypatch.setattr(settings, "svd_model_path", tmp_path / "models" / "svd_model.pkl")
    monkeypatch.setattr(settings, "chatbot_model_dir", tmp_path / "chatbot")
    (tmp_path / "data").mkdir()
    tfidf.reset_tfidf_index()
    monkeypatch.setattr(ml_model_recommend, "_model", None)
    monkeypatch.setattr(ml_model_recommend, "_model_mtime", None)
    monkeypatch.setattr(chatbot, "_model", None)
    yield
    tfidf.reset_tfidf_index()


@pytest.fixture
def mongo_db():
    return mongomock.MongoClient(tz_aware=True)["smart_food_test"]


@pytest.fixture
def products(mongo_db):
    mongo_db[PRODUCTS].insert_many(copy.deepcopy(FIXTURE_PRODUCTS))
    return FIXTURE_PRODUCTS


@pytest.fixture
def session_factory():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine, autoflush=False)


@pytest.fixture
def client(mongo_db, session_factory):
    def override_session():
        with session_factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    app.dependency_overrides[get_mongo_db] = lambda: mongo_db
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def register(client):
    """register("alice") -> (user_id, auth headers)."""

    def _register(username: str, password: str = "password123"):
        response = client.post("/api/v1/auth/signup/", json={"username": username, "password": password})
        assert response.status_code == 201, response.text
        login = client.post("/api/v1/auth/login/", json={"username": username, "password": password})
        assert login.status_code == 200, login.text
        body = login.json()
        return body["user"]["id"], {"Authorization": f"Bearer {body['access_token']}"}

    return _register


@pytest.fixture
def tfidf_files(products):
    """Generate real TF-IDF files for the fixture products with the utils scripts' code."""
    import pandas as pd
    from scipy.sparse import save_npz

    from utils.generate_tfidf_vectors import build_vectors
    from utils.preprocess_food_data import product_text

    rows = [
        {"food_id": p["product_id"], "product_name": p["product_name"], "text": product_text(p)} for p in products
    ]
    frame = pd.DataFrame(rows)
    frame.to_csv(settings.data_dir / tfidf.TEXT_FILE, index=False)
    _, matrix = build_vectors(frame["text"])
    save_npz(settings.data_dir / tfidf.MATRIX_FILE, matrix)
    return frame


def set_preferences(client, user_id, headers, **preferences):
    response = client.put(f"/api/v1/users/{user_id}/preferences", json=preferences, headers=headers)
    assert response.status_code == 200, response.text


def interact(client, headers, product_id, interaction_type):
    response = client.post(
        "/api/v1/interactions/", json={"product_id": product_id, "interaction_type": interaction_type}, headers=headers
    )
    assert response.status_code == 200, response.text
    return response.json()
