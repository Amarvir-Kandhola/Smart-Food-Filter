import pymongo
from pymongo import UpdateMany

def rename_food_id_to_product_id():
    # Connect to MongoDB
    client = pymongo.MongoClient("mongodb://localhost:27017/")
    db = client["smart_food_db"]
    interactions_collection = db["user_interactions"]

    # Create the update operation
    update_operation = {
        "$rename": {
            "food_id": "product_id"
        }
    }

    try:
        # Update all documents in the collection
        result = interactions_collection.update_many(
            filter={},  # Empty filter to match all documents
            update=update_operation,
            array_filters=None
        )

        print(f"Successfully updated {result.modified_count} documents")
        print(f"Matched {result.matched_count} documents")

    except Exception as e:
        print(f"An error occurred: {str(e)}")
    finally:
        client.close()

if __name__ == "__main__":
    rename_food_id_to_product_id()