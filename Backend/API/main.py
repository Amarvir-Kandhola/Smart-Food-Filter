from fastapi import FastAPI
from routers import (users, foods, auth, health, recommend_foods, user_interactions, content_based_recommendation, 
scan_barcode, popularity_based_recommendation, collaborative_filtering, ml_model_recommend, browse_foods, chatbot)
from fastapi.middleware.cors import CORSMiddleware


# Initialize the FastAPI application
app = FastAPI()

# Configures CORS (Cross-Origin Resource Sharing) middleware to allow requests 
# from the frontend (localhost:5173) with full permissions. This enables:
# - Requests from the specified origin
# - Credentials/cookies in requests  
# - All HTTP methods
# - All headers
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# The routers with prefixes
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/v1/users", tags=["Users"])
app.include_router(foods.router, prefix="/api/v1/foods", tags=["Foods"])
app.include_router(health.router, prefix="/api/v1/health", tags=["Health"])
app.include_router(recommend_foods.router, prefix="/api/v1/recommend", tags=["TF-IDF and Cosine Similarity Food Recommendation"])
app.include_router(user_interactions.router, prefix="/api/v1/interactions", tags=["User Interactions"])
app.include_router(content_based_recommendation.router, prefix="/api/v1/recommendations", tags=["Personalized Recommendations/ Content Based Filtering"])
app.include_router(scan_barcode.router, prefix="/api/v1/barcode", tags=["Barcode Scanning"])
app.include_router(popularity_based_recommendation.router, prefix="/api/v1/recommendations", tags=["Popular Recommendations"])
app.include_router(collaborative_filtering.router, prefix="/api/v1/recommendations", tags=["Collaborative Filtering"])
app.include_router(ml_model_recommend.router, prefix="/api/v1/recommendations", tags=["ML-Based Recommendations"])
app.include_router(browse_foods.router, prefix="/api/v1/browse", tags=["Browse Foods"])  
app.include_router(chatbot.router, prefix="/api/v1/chatbot", tags=["Chatbot"])



@app.get("/")
def read_root():
    return {"message": "Welcome to the Smart Food Filter API!"}