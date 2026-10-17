from motor.motor_asyncio import AsyncIOMotorClient

MONGO_URL = "mongodb://localhost:27017"
mongo_client = AsyncIOMotorClient(MONGO_URL)
mongo_db = mongo_client["smart_food_db"]
users_collection = mongo_db["users"]
foods_collection = mongo_db["new_products"]
