import pymongo
import pandas as pd

# Connect to MongoDB
client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
food_collection = db["new_products"]

# Fetch food items with ingredients, categories, and dietary tags
cursor = food_collection.find({}, {"product_id": 1, "product_name": 1, "ingredients_tags": 1, "categories_tags": 1, "dietary_restrictions_tags": 1, "ingredients_text": 1})

# Convert to DataFrame
food_data = []
for doc in cursor:
    text_data = " ".join([
        doc.get("product_name", ""),  # Product name
        " ".join(doc.get("ingredients_tags", [])),  # Ingredients
        " ".join(doc.get("categories_tags", [])),  # Categories
        " ".join(doc.get("dietary_restrictions_tags", [])),  # Dietary restrictions
        doc.get("ingredients_text", ""),  # Full ingredients text
    ])

    food_data.append({
        "food_id": str(doc["product_id"]),  # Food ID
        "product_name": doc.get("product_name", ""),  # Product name
        "text": text_data  # Combined text data
    })

# Create DataFrame
df = pd.DataFrame(food_data)

# Save to CSV for debugging
df.to_csv("food_text_data.csv", index=False)

print(f"Saved {len(df)} food items to 'food_text_data.csv'")