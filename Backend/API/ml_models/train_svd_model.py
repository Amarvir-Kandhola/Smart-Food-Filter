"""Train the SVD recommender on user interactions and save it to ml_models/svd_model.pkl.

Run from Backend/API:  python -m ml_models.train_svd_model
"""
import logging
import os
import pickle
import tempfile

from pymongo.database import Database
from surprise import SVD, Dataset, Reader, accuracy
from surprise.model_selection import train_test_split

from config import settings
from database.mongo import INTERACTIONS, get_mongo_db
from services.interactions import INTERACTION_SCORES, ratings_frame

logger = logging.getLogger(__name__)

MIN_RATINGS = 10
RATING_SCALE = (min(INTERACTION_SCORES.values()), max(INTERACTION_SCORES.values()))


def fetch_ratings(db: Database):
    interactions = list(db[INTERACTIONS].find({}, {"_id": 0, "user_id": 1, "product_id": 1, "interaction_type": 1}))
    return ratings_frame(interactions)


def train_svd_model(db: Database | None = None) -> dict:
    """Train, evaluate on a 20% hold-out, then refit on all data and save. Returns stats."""
    ratings = fetch_ratings(db if db is not None else get_mongo_db())
    if len(ratings) < MIN_RATINGS:
        raise ValueError(f"Not enough interactions to train (found {len(ratings)}, need at least {MIN_RATINGS}).")

    data = Dataset.load_from_df(ratings[["user_id", "product_id", "score"]], Reader(rating_scale=RATING_SCALE))

    trainset, testset = train_test_split(data, test_size=0.2, random_state=42)
    model = SVD(random_state=42)
    model.fit(trainset)
    rmse = accuracy.rmse(model.test(testset), verbose=False)

    # The saved model is trained on everything so every user and product is known to it
    full_trainset = data.build_full_trainset()
    model = SVD(random_state=42)
    model.fit(full_trainset)

    path = settings.svd_model_path
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile("wb", dir=path.parent, delete=False, suffix=".tmp") as tmp:
        pickle.dump(model, tmp)
    os.replace(tmp.name, path)  # atomic, so a running server never reads a half-written file

    stats = {
        "rmse": round(float(rmse), 4),
        "ratings": int(full_trainset.n_ratings),
        "users": int(full_trainset.n_users),
        "products": int(full_trainset.n_items),
    }
    logger.info("SVD model saved to %s: %s", path, stats)
    return stats


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    print(train_svd_model())
