import pymongo
import random
import logging
from datetime import datetime

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# MongoDB connection
client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
users_collection = db["users"]
interactions_collection = db["user_interactions"]
food_collection = db["new_products"]

# Dietary restrictions list
DIETARY_RESTRICTIONS = ["vegan", "vegetarian", "pescatarian", "gluten-free", "kosher", "halal", "keto", "paleo"]

# Common allergens list
COMMON_ALLERGENS = ["peanuts", "tree nuts", "nuts", "milk", "eggs", "fish", "shellfish", "soy", "wheat", "gluten"]

# Common disliked ingredients
DISLIKED_INGREDIENTS = ["mushrooms", "olives", "cilantro", "anchovies", "brussels sprouts", "onion"]  

# Interaction configuration
INTERACTION_TYPES = ["viewed", "liked", "disliked", "added_to_favorites"]
INTERACTION_WEIGHTS = [0.5, 0.3, 0.1, 0.1]
TARGET_INTERACTIONS_PER_USER = 50

def generate_preferences():
    """Generate random dietary preferences"""
    return {
        "dietary_restrictions": random.sample(DIETARY_RESTRICTIONS, k=random.randint(0, 3)),
        "allergens": random.sample(COMMON_ALLERGENS, k=random.randint(0, 3)),
        "disliked_ingredients": random.sample(DISLIKED_INGREDIENTS, k=random.randint(0, 3))
    }

def should_skip_food(food_item, preferences):
    """Check if food should be skipped based on preferences"""
    # Get ingredients text or use empty string if not present
    ingredients = food_item.get("ingredients_text", "").lower()
    
    # Check dietary restrictions
    for restriction in preferences.get("dietary_restrictions", []):
        # Skip non-vegan foods for vegans, etc.
        if restriction == "vegan" and "vegan" not in food_item.get("labels", "").lower():
            if any(animal_product in ingredients for animal_product in ["meat", "milk", "dairy", "egg", "honey"]):
                return True
    
    # Check allergens
    for allergen in preferences.get("allergens", []):
        if allergen.lower() in ingredients:
            return True
        
    # Check disliked ingredients
    for disliked in preferences.get("disliked_ingredients", []):
        if disliked.lower() in ingredients:
            return True
        
    return False

def generate_interactions_for_user(user_id, preferences):
    """Generate interactions for a user while respecting preferences"""
    existing_count = interactions_collection.count_documents({"user_id": user_id})
    if existing_count >= TARGET_INTERACTIONS_PER_USER:
        logger.info(f"User {user_id} already has {existing_count} interactions")
        return 0

    # Get all food items - limit to necessary number plus buffer to improve performance
    needed_interactions = TARGET_INTERACTIONS_PER_USER - existing_count
    if needed_interactions <= 0:
        return 0
    
    # Use random sampling from the database to reduce memory usage
    # Get a random sample of food items that's 3x what we need to ensure we have enough after filtering
    sample_size = min(needed_interactions * 3, food_collection.count_documents({}))
    pipeline = [{"$sample": {"size": sample_size}}]
    all_food = list(food_collection.aggregate(pipeline))
    
    # Filter food items based on preferences
    filtered_food = [f for f in all_food if not should_skip_food(f, preferences)]
    
    # Handle case where we don't have enough food items after filtering
    if len(filtered_food) < needed_interactions:
        logger.warning(f"Not enough food items for user {user_id} after filtering. Found {len(filtered_food)}, needed {needed_interactions}")
        # Get more food items if necessary
        if len(filtered_food) < 10:  # Arbitrary threshold
            more_food = list(food_collection.find({}).limit(needed_interactions * 2))
            filtered_food.extend([f for f in more_food if not should_skip_food(f, preferences) and f not in filtered_food])
    
    # Select random food items from filtered list
    # Use min to handle case where we still don't have enough items
    num_to_select = min(needed_interactions, len(filtered_food))
    selected_food = random.sample(filtered_food, num_to_select) if num_to_select > 0 else []
    
    interactions = []
    for food in selected_food:
        interactions.append({
            "user_id": user_id,
            "food_id": food.get("product_id", str(food.get("_id"))),  # Fallback to _id if product_id doesn't exist
            "product_name": food.get("product_name", "Unknown"),
            "interaction_type": random.choices(INTERACTION_TYPES, INTERACTION_WEIGHTS)[0],
            "timestamp": datetime.utcnow()
        })

    if interactions:
        # Use bulk insert with ordered=False for better performance
        try:
            interactions_collection.insert_many(interactions, ordered=False)
            logger.info(f"Added {len(interactions)} interactions for user {user_id}")
            return len(interactions)
        except pymongo.errors.BulkWriteError as e:
            # Handle potential duplicates
            logger.warning(f"Bulk insert error for user {user_id}: {str(e)}")
            return len(interactions) - len(e.details.get('writeErrors', []))
    return 0

def main():
    # Get all users from MongoDB
    users = list(users_collection.find({}))
    logger.info(f"Found {len(users)} users in MongoDB")

    total_generated = 0
    total_preferences_updated = 0

    for user in users:
        user_id = user["user_id"]
        
        # Ensure preferences exist and are properly structured
        preferences = user.get("preferences", {})
        needs_update = False
        
        # Check and update preferences structure
        for field in ["dietary_restrictions", "allergens", "disliked_ingredients"]:
            if field not in preferences or not isinstance(preferences[field], list):
                preferences[field] = []
                needs_update = True
                
        # Generate new preferences if any field is empty
        if needs_update or not any(preferences.values()):
            new_prefs = generate_preferences()
            preferences.update(new_prefs)
            users_collection.update_one(
                {"_id": user["_id"]},
                {"$set": {"preferences": preferences, "updated_at": datetime.utcnow()}}
            )
            total_preferences_updated += 1
            logger.info(f"Updated preferences for user {user_id}")

        # Generate interactions with filtered food items
        try:
            user_interactions = generate_interactions_for_user(user_id, preferences)
            total_generated += user_interactions
        except Exception as e:
            logger.error(f"Error generating interactions for user {user_id}: {str(e)}")

    logger.info(f"Updated preferences for {total_preferences_updated} users")
    logger.info(f"Generated {total_generated} total interactions")

if __name__ == "__main__":
    main()