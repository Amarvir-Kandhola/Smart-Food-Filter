import logging
import pickle
import threading

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database

from config import settings
from database.mongo import get_mongo_db
from dependencies.auth import authorize_user, get_current_user
from ml_models.train_svd_model import train_svd_model
from models.postgres_models import User
from services.interactions import user_product_ids
from services.recommendations import get_preferences, response, suitable_cards

router = APIRouter()
logger = logging.getLogger(__name__)

_model = None
_model_mtime: float | None = None
_lock = threading.Lock()


def is_loaded() -> bool:
    return _model is not None


def get_svd_model():
    """The trained model, reloaded automatically when the file on disk changes."""
    global _model, _model_mtime
    path = settings.svd_model_path
    if not path.exists():
        return None
    mtime = path.stat().st_mtime
    with _lock:
        if _model is None or mtime != _model_mtime:
            with open(path, "rb") as file:
                _model = pickle.load(file)
            _model_mtime = mtime
            logger.info("Loaded SVD model from %s", path)
    return _model


def svd_rankings(model, user_id: int, exclude: set[str]) -> list[tuple[str, float]]:
    """Predicted rating for every product the model knows, best first."""
    trainset = model.trainset
    inner_user = trainset.to_inner_uid(user_id)
    exclude = exclude | {trainset.to_raw_iid(item) for item, _ in trainset.ur[inner_user]}

    predictions = []
    for inner_item in trainset.all_items():
        product_id = trainset.to_raw_iid(inner_item)
        if product_id not in exclude:
            estimate = model.predict(user_id, product_id).est
            if estimate > 0:  # ratings below zero mean the user would probably dislike it
                predictions.append((product_id, estimate))
    predictions.sort(key=lambda item: item[1], reverse=True)
    return predictions


@router.get("/ML_recommend/{user_id}")
def recommend_foods(
    num_recommendations: int = Query(10, gt=0, le=100),
    user: User = Depends(authorize_user),
    db: Database = Depends(get_mongo_db),
):
    """SVD matrix-factorisation recommendations from the user's past interactions."""
    model = get_svd_model()
    if model is None:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "The SVD model has not been trained yet. Train it on the System page."
        )

    interacted = user_product_ids(db, user.id)
    if not interacted:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No interactions yet. Like or view some foods first.")

    try:
        ranked = svd_rankings(model, user.id, interacted)
    except ValueError:  # user not in the trainset
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "The model was trained before your first interactions. Retrain it on the System page.",
        )

    recommendations = suitable_cards(
        db, ranked, get_preferences(db, user.id), num_recommendations, score_key="predicted_rating"
    )
    return response(user.id, recommendations, num_recommendations)


@router.post("/train-svd-model", summary="Train SVD")
def train_svd(_: User = Depends(get_current_user), db: Database = Depends(get_mongo_db)):
    """Retrain the SVD model on the latest interactions. The new model is used straight away."""
    try:
        stats = train_svd_model(db)
    except ValueError as error:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(error))
    get_svd_model()
    return {"message": "SVD model retrained successfully and updated.", **stats}
