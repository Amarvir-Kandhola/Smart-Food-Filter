import logging
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import PyMongoError
from sqlalchemy.exc import SQLAlchemyError

from config import settings
from database.mongo import ensure_indexes, get_mongo_db
from routers import (
    auth,
    browse_foods,
    chatbot,
    collaborative_filtering,
    content_based_recommendation,
    foods,
    health,
    ml_model_recommend,
    popularity_based_recommendation,
    recommend_foods,
    scan_barcode,
    user_interactions,
    users,
)
from services.tfidf import TfidfUnavailable

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("smart_food_filter")


def _create_indexes() -> None:
    try:
        ensure_indexes(get_mongo_db())
    except PyMongoError as error:
        logger.warning("Could not create MongoDB indexes (is MongoDB running?): %s", error)


@asynccontextmanager
async def lifespan(_: FastAPI):
    # In the background so the API starts (and /health answers) even if MongoDB is down
    threading.Thread(target=_create_indexes, daemon=True).start()
    yield


app = FastAPI(title="Smart Food Filter API", version="2.0", lifespan=lifespan)


@app.exception_handler(PyMongoError)
async def mongo_error(_: Request, error: PyMongoError):
    logger.error("MongoDB error: %s", error)
    return JSONResponse({"detail": "MongoDB is unavailable. Check that mongod is running."}, status_code=503)


@app.exception_handler(SQLAlchemyError)
async def postgres_error(_: Request, error: SQLAlchemyError):
    logger.error("PostgreSQL error: %s", error)
    return JSONResponse({"detail": "PostgreSQL is unavailable. Check the database and POSTGRES_URL."}, status_code=503)


@app.exception_handler(TfidfUnavailable)
async def tfidf_missing(_: Request, error: TfidfUnavailable):
    return JSONResponse({"detail": str(error)}, status_code=503)


@app.middleware("http")
async def unexpected_errors(request: Request, call_next):
    # Turns crashes into JSON inside the CORS middleware, so the browser can read the error
    try:
        return await call_next(request)
    except Exception:
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse({"detail": "Internal server error"}, status_code=500)


# Added last so it wraps everything above, including error responses
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API = "/api/v1"
app.include_router(auth.router, prefix=f"{API}/auth", tags=["Authentication"])
app.include_router(users.router, prefix=f"{API}/users", tags=["Users"])
app.include_router(foods.router, prefix=f"{API}/foods", tags=["Foods"])
app.include_router(browse_foods.router, prefix=f"{API}/browse", tags=["Browse Foods"])
app.include_router(scan_barcode.router, prefix=f"{API}/barcode", tags=["Barcode Scanning"])
app.include_router(user_interactions.router, prefix=f"{API}/interactions", tags=["User Interactions"])
app.include_router(recommend_foods.router, prefix=f"{API}/recommend", tags=["Similar Foods (TF-IDF)"])
app.include_router(
    content_based_recommendation.router, prefix=f"{API}/recommendations", tags=["Content-Based Recommendations"]
)
app.include_router(
    popularity_based_recommendation.router, prefix=f"{API}/recommendations", tags=["Popular Recommendations"]
)
app.include_router(collaborative_filtering.router, prefix=f"{API}/recommendations", tags=["Collaborative Filtering"])
app.include_router(ml_model_recommend.router, prefix=f"{API}/recommendations", tags=["ML-Based Recommendations"])
app.include_router(chatbot.router, prefix=f"{API}/chatbot", tags=["Chatbot"])
app.include_router(health.router, prefix=f"{API}/health", tags=["Health"])


@app.get("/")
def read_root():
    return {"message": "Welcome to the Smart Food Filter API!", "docs": "/docs"}
