from fastapi import APIRouter, UploadFile, File, HTTPException
from dependencies.barcode_reader import scan_barcode
import pymongo

router = APIRouter()

# MongoDB Connection
client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
food_collection = db["new_products"]

@router.post("/scan")
async def scan_barcode_api(file: UploadFile = File(...)):
    """Scans barcode from an uploaded image and checks if it exists in the database."""
    barcode_data = scan_barcode(await file.read())

    if not barcode_data:
        raise HTTPException(status_code=400, detail="No barcode detected.")
    
    # Check if barcode exists in the database
    product = food_collection.find_one(
        {"product_id": barcode_data},
        {"_id": 0, "product_id": 1, "product_name": 1, "ingredients_text": 1, "allergens_tags": 1, "nutriments": 1}
    )

    if not product:
        raise HTTPException(status_code=404, detail="Product not found in database.")

    return {
        "message": "Barcode successfully scanned!",
        "barcode": barcode_data,
        "product_details": product
    }
