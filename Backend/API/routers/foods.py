import logging
from fastapi import APIRouter, HTTPException, Query
from pymongo import MongoClient
from bson import ObjectId
from typing import Optional, List
import time
import re

# Initialize FastAPI router
router = APIRouter()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("routers.foods")

# MongoDB connection
client = MongoClient("mongodb://localhost:27017/")

# Food products database
db = client["smart_food_db"]  # Updated to the new database
food_collection = db["new_products"]  # Updated to the new collection

# User preferences database
user_db = client["smart_food_db"]  # Assuming users are in the same database
users_collection = user_db["users"] 

# Define the fields we care about
REQUIRED_FIELDS = {
    "_id": 1,
    "product_id": 1,
    "product_name": 1,
    "brands": 1,
    "ingredients_text": 1,
    "nutriments": 1,
    "allergens_tags": 1,
    "nutriscore_grade": 1,
    "nova_group": 1,
    "categories_tags": 1
}

# The search route is first to avoid conflicts
@router.get("/search")
async def search_foods(
    name: Optional[str] = Query(None, description="Filter by product name"),
    barcode: Optional[str] = Query(None, description="Filter by barcode (_id)"),
    ingredients: Optional[str] = Query(None, description="Comma-separated list of ingredients"),
    allergens: Optional[str] = Query(None, description="Comma-separated list of allergens")
):
    """
    Search food products based on name, barcode, ingredients, or allergens.
    """
    try:
        logger.info("Entering search_foods function")
        logger.info(f"Received search request: name={name}, barcode={barcode}, ingredients={ingredients}, allergens={allergens}")

        query = {}

        # Search by product name (case-insensitive regex)
        if name:
            query["product_name"] = {"$regex": f".*{name}.*", "$options": "i"}

        # Search by barcode (exact match)
        if barcode:
            # Handle both ObjectId and string barcodes
            if ObjectId.is_valid(barcode):
                query["_id"] = ObjectId(barcode)
            else:
                query["product_id"] = barcode  # Updated to use product_id instead of _id

        # Search by multiple ingredients (if any match)
        if ingredients:
            ingredient_list = [ingredient.strip().lower() for ingredient in ingredients.split(",")]
            query["ingredients_text"] = {"$regex": "|".join(ingredient_list), "$options": "i"}

        # Search by multiple allergens (if any match)
        if allergens:
            allergen_list = [allergen.strip().lower() for allergen in allergens.split(",")]
            # Add a prefix (e.g., "en:") if required
            allergen_list = [f"en:{allergen}" for allergen in allergen_list]
            query["allergens_tags"] = {"$in": allergen_list}

        logger.info(f"Constructed query: {query}")

        # Execute query
        products = list(food_collection.find(query, REQUIRED_FIELDS).limit(20))

        # Convert ObjectId to string
        for product in products:
            if "_id" in product:
                product["_id"] = str(product["_id"])

        logger.info(f"Found {len(products)} matching products")

        return {"products": products}

    except Exception as e:
        logger.error(f"Error in search_foods: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/categories")
def list_dietary_categories():
    """
    Retrieve all available dietary categories from the food database.
    
    Categories can include dietary preferences such as:
    - Vegan
    - Gluten-free
    - Vegetarian
    - Halal
    - Kosher
    """
    try:
        # Aggregate unique dietary categories from the food collection
        categories_cursor = food_collection.distinct("dietary_restrictions_tags")
        
        if not categories_cursor:
            raise HTTPException(status_code=404, detail="No dietary categories found")

        return {"dietary_categories": categories_cursor}
    
    except Exception as e:
        logger.error(f"Error retrieving dietary categories: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")


# Define dietary restriction mappings for both check and recommendations
DIETARY_RESTRICTIONS_INGREDIENTS_MAP = {
    "vegan": ["en:milk", "en:cheese", "en:butter", "en:yogurt", "en:honey", "en:egg", "en:gelatin", "en:casein",
              "en:whey", "en:meat", "en:chicken", "en:pork", "en:beef", "en:fish", "en:seafood", "en:cream", "en:dairy", 
              "en:rennet", "en:bacon", "en:ham", "en:steak"],
    "vegetarian": ["en:meat", "en:chicken", "en:pork", "en:beef", "en:fish", "en:seafood", "en:gelatin", "en:rennet"],
    "pescatarian": ["en:meat", "en:chicken", "en:pork", "en:beef"],  
    "gluten-free": ["en:wheat", "en:barley", "en:rye", "en:malt", "en:triticale", "en:gluten", "en:semolina", "en:durum-wheat", "en:durum-wheat-semolina"],
    "kosher": ["en:pork", "en:gelatin", "en:shellfish", "en:crustacean", "en:improperly-slaughtered-meat"],
    "halal": ["en:pork", "en:gelatin", "en:alcohol", "en:non-halal-meat"],
    "keto": ["en:wheat", "en:rice", "en:oats", "en:corn", "en:barley", "en:sugar", "en:honey", "en:maple-syrup", 
     "en:potato", "en:sweet-potato", "en:yam", "en:parsnip", "en:beans", "en:lentils", "en:chickpeas", "en:soy", 
     "en:banana", "en:apple", "en:grape", "en:mango"],
     "paleo": ["en:wheat", "en:rice", "en:corn", "en:oats", "en:barley", "en:rye", "en:beans", "en:lentils", "en:soy", 
      "en:peanut", "en:milk", "en:cheese", "en:butter", "en:yogurt", "en:sugar", "en:high-fructose-corn-syrup", 
      "en:aspartame", "en:vegetable-oil", "en:canola-oil", "en:soybean-oil", "en:beer", "en:wine", "en:spirits"]
}

# Create maps for title-based checking with context awareness
RESTRICTED_TITLE_TERMS = {
    "vegan": ["milk", "cheese", "butter", "yogurt", "honey", "egg", "gelatin", "casein", "whey", "meat", 
              "chicken", "pork", "beef", "fish", "seafood", "cream", "dairy", "rennet", "bacon", "ham", "steak"],
    "vegetarian": ["meat", "chicken", "pork", "beef", "fish", "seafood", "gelatin", "rennet", "bacon", "ham"],
    "pescatarian": ["meat", "chicken", "pork", "beef", "bacon", "ham", "steak", "burger"],
    "gluten-free": ["wheat", "barley", "rye", "malt", "triticale", "gluten", "semolina", "durum", "pasta", "bread", "flour"],
    "kosher": ["pork", "gelatin", "shellfish", "crustacean", "bacon", "ham"],
    "halal": ["pork", "gelatin", "alcohol", "wine", "beer", "spirits", "bacon", "ham"],
    "keto": ["sugar", "sweet", "candy", "chocolate", "soda", "bread", "pasta", "rice", "cereal", "wheat", "potato", "chips"],
    "paleo": ["dairy", "grain", "cereal", "pasta", "bread", "processed", "candy", "soda", "sugar", "syrup"]
}

# Terms that require contextual analysis
CONTEXTUAL_TERMS = {
    "sausage": {
        "vegan": ["vegan sausage", "vegan sausages", "plant-based sausage", "plant-based sausages", 
                  "vegetable sausage", "vegetable sausages", "vegetarian sausage", "vegetarian sausages", 
                  "meatless sausage", "meatless sausages"],
        "vegetarian": ["vegetarian sausage", "vegetarian sausages", "veggie sausage", "veggie sausages", 
                       "plant-based sausage", "plant-based sausages", "meatless sausage", "meatless sausages"]
    },
    "burger": {
        "vegan": ["vegan burger", "vegan burgers", "plant-based burger", "plant-based burgers", 
                  "vegetable burger", "vegetable burgers", "vegetarian burger", "vegetarian burgers", 
                  "meatless burger", "meatless burgers"],
        "vegetarian": ["vegetarian burger", "vegetarian burgers", "veggie burger", "veggie burgers", 
                       "plant-based burger", "plant-based burgers", "meatless burger", "meatless burgers"]
    },
    "milk": {
        "vegan": ["almond milk", "soy milk", "oat milk", "coconut milk", "cashew milk", "rice milk", "plant milk", "plant-based milk"]
    },
    "cheese": {
        "vegan": ["vegan cheese", "plant-based cheese", "non-dairy cheese", "dairy-free cheese"]
    },
    "yogurt": {
        "vegan": ["vegan yogurt", "plant-based yogurt", "non-dairy yogurt", "soy yogurt", "coconut yogurt", "almond yogurt"]
    }
}

ALLERGEN_TITLE_TERMS = {
    "en:milk": ["milk", "dairy", "cheese", "butter", "cream", "yogurt"],
    "en:eggs": ["egg", "eggs", "omelet", "omelette", "mayonnaise"],
    "en:nuts": ["nut", "nuts", "almond", "pecan", "walnut", "cashew", "pistachio", "hazelnut"],
    "en:peanuts": ["peanut", "peanuts"],
    "en:soy": ["soy", "soya", "tofu", "edamame"],
    "en:wheat": ["wheat", "bread", "pasta", "flour", "cereal"],
    "en:fish": ["fish", "salmon", "tuna", "cod", "tilapia", "sardine", "anchovy"],
    "en:shellfish": ["shellfish", "shrimp", "crab", "lobster", "prawn", "scallop", "mussel", "clam"],
    "en:gluten": ["gluten", "wheat", "barley", "rye", "bread", "pasta", "cereal"]
}

@router.get("/recommendations")
async def get_food_recommendations(
    user_id: int = Query(..., description="User ID to fetch preferences for recommendations"),
    top_n: int = Query(10, description="Number of recommendations to return", gt=0, le=100)
):
    """
    Get recommended foods based on the user's dietary preferences, allergens, and dislikes.
    Returns between 1 and 100 recommendations based on the top_n parameter.
    """
    try:
        logger.info(f"Fetching {top_n} recommendations for user_id={user_id}")
        
        # Fetch User Preferences
        user = users_collection.find_one(
            {"user_id": user_id},
            projection={"user_name": 1, "preferences": 1}
        )
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        user_name = user.get("user_name", "Unknown")
        preferences = user.get("preferences", {})
        
        # Extract preferences
        dietary_restrictions = preferences.get("dietary_restrictions", [])
        allergens = preferences.get("allergens", [])
        disliked_ingredients = preferences.get("disliked_ingredients", [])
        
        # Dietary restrictions mapping
        dietary_restrictions_map = {
            "vegetarian": "en:vegetarian",
            "gluten-free": "en:no-gluten",
            "vegan": "en:vegan",
            "no-palm-oil": "en:no-palm-oil",
            "kosher": "en:kosher",
            "halal": "en:halal",
            "keto": "en:keto",  
            "paleo": "en:paleo"  
        }
        
        # Build match conditions
        match_query = {}
        
        # Handle allergens
        if allergens:
            normalized_allergens = [f"en:{allergen.lower()}" for allergen in allergens]
            match_query["allergens_tags"] = {"$nin": normalized_allergens}
        
        # Handle disliked ingredients
        if disliked_ingredients:
            normalized_dislikes = [f"en:{item.lower()}" for item in disliked_ingredients]
            match_query["ingredients_tags"] = {"$nin": normalized_dislikes}

        # Handle dietary restrictions with more advanced logic
        if dietary_restrictions:
            diet_tags = [dietary_restrictions_map[r] for r in dietary_restrictions 
                       if r in dietary_restrictions_map]
            
            # For dietary restrictions, we also need to exclude products with restricted ingredients
            restricted_ingredients_query = []
            
            for restriction in dietary_restrictions:
                if restriction in DIETARY_RESTRICTIONS_INGREDIENTS_MAP:
                    restricted_items = DIETARY_RESTRICTIONS_INGREDIENTS_MAP[restriction]
                    if restricted_items:
                        restricted_ingredients_query.extend(restricted_items)
            
            # Add the ingredients exclusion if any restricted ingredients were found
            if restricted_ingredients_query:
                if "ingredients_tags" not in match_query:
                    match_query["ingredients_tags"] = {"$nin": restricted_ingredients_query}
                else:
                    # Extend the existing $nin array with our new restricted ingredients
                    match_query["ingredients_tags"]["$nin"].extend(restricted_ingredients_query)
            
            # Add the dietary restriction tags requirement
            if diet_tags:
                match_query["dietary_restrictions_tags"] = {"$in": diet_tags}
        
        # Optimize sample size
        sample_size = min(top_n * 2, 50) if top_n <= 20 else min(top_n * 1.5, 100)
        
        pipeline = [
            {"$match": match_query},
            {"$sample": {"size": sample_size}},
            {"$limit": top_n},
            {"$project": REQUIRED_FIELDS}
        ]
        
        start_time = time.time()
        
        recommended_foods = list(food_collection.aggregate(
            pipeline, 
            maxTimeMS=900000,
            hint={"allergens_tags": 1} 
        ))
        
        query_time = time.time() - start_time
        
        if query_time > 0.5:
            logger.info(f"Query executed in {query_time:.3f} seconds, found {len(recommended_foods)} items")
        
        # Fallback for few results
        if len(recommended_foods) < min(3, top_n):
            logger.info("Few results with strict query, trying relaxed approach")
            
            relaxed_query = {}
            if allergens:
                relaxed_query["allergens_tags"] = match_query.get("allergens_tags")
            
            relaxed_pipeline = [
                {"$match": relaxed_query},
                {"$sample": {"size": top_n * 2}},
                {"$limit": top_n},
                {"$project": REQUIRED_FIELDS}
            ]
            
            recommended_foods = list(food_collection.aggregate(
                relaxed_pipeline, 
                maxTimeMS=3000,
                hint={"allergens_tags": 1}
            ))
        
        # Post-process results for contextual filtering
        # This ensures we don't recommend items that should be excluded based on contextual analysis
        if dietary_restrictions:
            filtered_foods = []
            for food in recommended_foods:
                if is_contextually_suitable(food, dietary_restrictions):
                    filtered_foods.append(food)
            
            # If we have enough after filtering, use the filtered list
            if len(filtered_foods) >= min(3, top_n):
                recommended_foods = filtered_foods
        
        # Convert ObjectId to string
        for food in recommended_foods:
            if "_id" in food:
                food["_id"] = str(food["_id"])
        
        return {
            "user_id": user_id,
            "user_name": user_name,
            "message": f"Recommendations for {user_name} (User ID: {user_id})",
            "recommendations": recommended_foods,
            "count": len(recommended_foods),
            "requested_count": top_n
        }

    except Exception as e:
        logger.error(f"Error in get_food_recommendations: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

def is_contextually_suitable(food, dietary_restrictions):
    """
    Strictly checks if a food item is suitable based on its name.
    - Rejects generic terms (e.g., "sausage") unless explicitly labeled (e.g., "vegetarian sausage").
    """
    product_name = food.get("product_name", "").lower()
    
    for restriction in dietary_restrictions:
        if restriction not in ["vegan", "vegetarian"]:
            continue  # Skip non-relevant restrictions
            
        for term, contexts in CONTEXTUAL_TERMS.items():
            # Check if the product name contains the term (e.g., "sausage")
            if term in product_name:
                # Check if any acceptable variant (e.g., "vegetarian sausage") is present
                acceptable_variants = contexts.get(restriction, [])
                has_acceptable_variant = any(
                    variant in product_name 
                    for variant in acceptable_variants
                )
                
                # If the term exists but no acceptable variant is found, reject
                if not has_acceptable_variant:
                    return False
                    
    # If all checks pass, approve
    return True

@router.get("/")
async def get_food_products(
    skip: int = Query(0, ge=0, description="Number of documents to skip"),
    limit: int = Query(100, ge=1, le=1000, description="Number of documents to return")
):
    """
    Retrieve a paginated list of food products from the MongoDB database.
    Only fetches the required fields to handle inconsistent document structures.
    """
    try:
        # Fetch products with pagination and projection
        products = list(food_collection.find({}, REQUIRED_FIELDS).skip(skip).limit(limit))

        # Convert ObjectId to string for JSON serialization
        for product in products:
            if "_id" in product:
                product["_id"] = str(product["_id"])
        
        return {"products": products}
    except Exception as e:
        logger.error(f"Error fetching food products: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")
    
@router.get("/{food_id}/check")
def check_food_item(food_id: str, user_id: int):
    """
    Validate if a product fits a user's dietary preferences.

    - food_id: The barcode of the food item.
    - user_id: The user's ID to fetch their preferences.
    """
    try:
        # Retrieve the food item
        product = food_collection.find_one({"product_id": food_id}, REQUIRED_FIELDS)
        if not product:
            raise HTTPException(status_code=404, detail="Food item not found")
        
        # Get the product name
        product_name = product.get("product_name", "Unknown Product")
        # Get product title/name for additional checking
        product_title = product_name.lower()

        # Retrieve user preferences
        user = users_collection.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        preferences = user.get("preferences", {})
        dietary_restrictions = preferences.get("dietary_restrictions", [])
        allergens = preferences.get("allergens", [])
        disliked_ingredients = preferences.get("disliked_ingredients", [])

        logger.info(f"User Preferences: {preferences}")

        # Normalize dietary restrictions
        dietary_restrictions_map = {
            "vegetarian": "en:vegetarian",
            "gluten-free": "en:no-gluten",
            "vegan": "en:vegan",
            "no-palm-oil": "en:no-palm-oil",
            "kosher": "en:kosher",
            "halal": "en:halal",
            "keto": "en:keto",  
            "paleo": "en:paleo"  
        }
        dietary_restrictions_tags = [dietary_restrictions_map.get(restriction, f"en:{restriction}") for restriction in dietary_restrictions]

        # Normalize allergens
        allergens = [f"en:{allergen.lower()}" for allergen in allergens]

        # Extract food attributes
        ingredients_tags = product.get("ingredients_tags", [])  
        allergens_tags = product.get("allergens_tags", [])  
        dietary_restrictions_tags_food = product.get("dietary_restrictions_tags", [])  
        
        # For better matching, also get the raw ingredients text
        ingredients_text = product.get("ingredients_text", "").lower()

        # Collect violations in separate lists
        restriction_violations = set()
        allergen_violations = set()
        disliked_violations = set()

        # Check for dietary restriction violations in ingredients
        for restriction in dietary_restrictions:
            normalized_restriction = dietary_restrictions_map.get(restriction, f"en:{restriction}")
            
            # For halal and kosher, we need to check for the presence of forbidden ingredients
            # even if the product doesn't have explicit halal/kosher tags
            if restriction in ["halal", "kosher", "keto", "paleo"]:
                restricted_ingredients = DIETARY_RESTRICTIONS_INGREDIENTS_MAP.get(restriction, [])
                for ingredient in restricted_ingredients:
                    if ingredient in ingredients_tags or ingredient in allergens_tags:
                        restriction_violations.add(ingredient.replace("en:", ""))
                
                # Check title for these restrictions
                title_terms = RESTRICTED_TITLE_TERMS.get(restriction, [])
                for term in title_terms:
                    if term in product_title or f" {term} " in f" {product_title} ":
                        restriction_violations.add(term)
                        
                continue  # Skip the rest of the loop for these special cases
            
            # For other dietary restrictions, check if the product is explicitly labeled
            if normalized_restriction in dietary_restrictions_tags_food:
                continue  # Already labeled as compliant
            
            # Check for gluten-free violation in allergens
            if restriction == "gluten-free" and "en:gluten" in allergens_tags:
                restriction_violations.add("gluten")
            
            # Check restricted ingredients
            restricted_ingredients = DIETARY_RESTRICTIONS_INGREDIENTS_MAP.get(restriction, [])
            for ingredient in restricted_ingredients:
                if ingredient in ingredients_tags:
                    restriction_violations.add(ingredient.replace("en:", ""))
            
            # Check allergens list against restrictions (for vegetarian/vegan)
            if restriction in ["vegan", "vegetarian"]:
                for allergen in allergens_tags:
                    if allergen in restricted_ingredients:
                        restriction_violations.add(allergen.replace("en:", ""))
            
            # Check title for these restrictions with contextual analysis
            title_terms = RESTRICTED_TITLE_TERMS.get(restriction, [])
            for term in title_terms:
                if term in product_title or f" {term} " in f" {product_title} ":
                    # Check for contextual exceptions
                    if term in CONTEXTUAL_TERMS and restriction in CONTEXTUAL_TERMS[term]:
                        is_acceptable = False
                        acceptable_variants = CONTEXTUAL_TERMS[term][restriction]
                        
                        # Check if any acceptable variant is in the product name or ingredients
                        for variant in acceptable_variants:
                            if variant in product_title or variant in ingredients_text:
                                is_acceptable = True
                                break
                                
                        # Only add violation if not an acceptable variant
                        if not is_acceptable:
                            restriction_violations.add(term)
                    else:
                        restriction_violations.add(term)

        # Check for allergens in ingredients and tags
        for allergen in allergens:
            if allergen in allergens_tags:
                allergen_violations.add(allergen.replace("en:", ""))
            
            # Also check title for allergen terms
            title_terms = ALLERGEN_TITLE_TERMS.get(allergen, [])
            for term in title_terms:
                if term in product_title or f" {term} " in f" {product_title} ":
                    allergen_violations.add(allergen.replace("en:", ""))

        # Improved disliked ingredients matching
        for disliked in disliked_ingredients:
            disliked_lower = disliked.lower()
            found = False
            
            # Direct tag matching - exact and partial
            for tag in ingredients_tags:
                tag_name = tag.replace("en:", "")
                # Check if disliked is the exact tag or a substring of the tag
                if tag_name == disliked_lower or disliked_lower in tag_name.split('-'):
                    disliked_violations.add(disliked)
                    found = True
                    break
            
            if found:
                continue
                
            # Check ingredients text directly for more comprehensive matching
            if disliked_lower in ingredients_text:
                disliked_violations.add(disliked)
                continue
            
            # Check title for disliked ingredients
            if disliked_lower in product_title or f" {disliked_lower} " in f" {product_title} ":
                disliked_violations.add(disliked)
                continue
                
            # Check specific cases for common ingredients
            if disliked_lower == "onion":
                onion_related = ["en:onion", "en:spring-onion", "en:onion-family-vegetable"]
                for onion_tag in onion_related:
                    if onion_tag in ingredients_tags:
                        disliked_violations.add(disliked)
                        found = True
                        break
                        
                # Check title for onion
                if "onion" in product_title:
                    disliked_violations.add(disliked)

        # Convert sets to lists
        restriction_violations = list(restriction_violations)
        allergen_violations = list(allergen_violations)
        disliked_violations = list(disliked_violations)

        # Determine if the food is suitable
        is_suitable = not (allergen_violations or restriction_violations or disliked_violations)

        # Log detailed results for debugging
        logger.info(f"Food ID: {food_id}")
        logger.info(f"Product Name: {product_name}")
        logger.info(f"Is Suitable: {is_suitable}")
        logger.info(f"Allergen Violations: {allergen_violations}")
        logger.info(f"Restriction Violations: {restriction_violations}")
        logger.info(f"Disliked Violations: {disliked_violations}")

        return {
            "food_id": food_id,
            "product_name": product_name,
            "is_suitable": is_suitable,
            "allergen_violations": allergen_violations if allergen_violations else "None detected",
            "restriction_violations": restriction_violations if restriction_violations else "None detected",
            "disliked_violations": disliked_violations if disliked_violations else "None detected"
        }
    
    except Exception as e:
        logger.error(f"Error checking food item: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")

# The food_id route is last to prevent conflicts
@router.get("/{food_id}")
def get_food_item(food_id: str):
    """
    Retrieve details about a specific food product by its ID (barcode).
    Handles missing fields gracefully.
    """
    try:
        # Find the product by barcode
        product = food_collection.find_one({"product_id": food_id}, REQUIRED_FIELDS)  
        if not product:
            raise HTTPException(status_code=404, detail="Food item not found")

        return {
            "id": str(product.get("_id", "Unknown")),
            "name": product.get("product_name", "Unknown"),
            "brands": product.get("brands", "Unknown"),
            "ingredients": product.get("ingredients_text", "No ingredients listed"),
            "nutritional_info": product.get("nutriments", {}),
            "allergens": product.get("allergens_tags", []),
            "nutriscore": product.get("nutriscore_grade", "Unknown"),
            "nova_group": product.get("nova_group", "Unknown"),
            "categories": product.get("categories_tags", [])
        }
    except Exception as e:
        logger.error(f"Error fetching food item: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal Server Error")

