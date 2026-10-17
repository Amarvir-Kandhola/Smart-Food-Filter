from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from pymongo.database import Database
from sqlalchemy import text
from sqlalchemy.orm import Session

from config import settings
from database.mongo import get_mongo_db
from database.postgres import get_session
from routers import chatbot, ml_model_recommend
from services import tfidf

router = APIRouter()


def _optional(loaded: bool, present: bool) -> str:
    return "loaded" if loaded else "available" if present else "missing"


@router.get("/")
def health_check(session: Session = Depends(get_session), db: Database = Depends(get_mongo_db)):
    """Database connectivity, plus whether the optional model files are in place."""
    services = {}
    try:
        session.execute(text("SELECT 1"))
        services["postgres"] = "ok"
    except Exception as error:
        services["postgres"] = f"error: {error.__class__.__name__}"
    try:
        db.command("ping")
        services["mongo"] = "ok"
    except Exception as error:
        services["mongo"] = f"error: {error.__class__.__name__}"

    services["tfidf"] = _optional(tfidf.is_loaded(), tfidf.files_present())
    services["svd_model"] = _optional(ml_model_recommend.is_loaded(), settings.svd_model_path.exists())
    services["chatbot"] = _optional(chatbot.is_loaded(), chatbot.model_file_present())

    healthy = services["postgres"] == "ok" and services["mongo"] == "ok"
    body = {
        "status": "OK" if healthy else "FAIL",
        "message": "All systems operational" if healthy else "A database is unavailable",
        "services": services,
    }
    return JSONResponse(body, status_code=200 if healthy else 503)
