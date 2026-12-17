"""Load a small real Open Food Facts sample into smart_food_db.new_products for the demo.

Instead of restoring the 60 GB dump, this pulls a few hundred UK products per category from
the OFF API and stores them in the same shape Backend/Database/mongo/migrate_off.js produces.
It also adds the products whose barcodes appear in Backend/API/utils/test_images/Working Images,
so the barcode scanner finds them.

Run from Backend/API (inside the demo backend container):
    python /repo/scripts/demo/seed_off_sample.py
"""
import sys
import time
from pathlib import Path

import requests

sys.path.insert(0, str(Path.cwd()))
from database.mongo import PRODUCTS, ensure_indexes, get_mongo_db  # noqa: E402
from dependencies.barcode_reader import scan_barcode  # noqa: E402

HEADERS = {"User-Agent": "SmartFoodFilterDemo/1.0 (demo seed script)"}
SEARCH_URL = "https://world.openfoodfacts.org/api/v2/search"
PRODUCT_URL = "https://world.openfoodfacts.org/api/v2/product/{}"
CATEGORIES = [
    "chocolates", "crisps", "milks", "plant-based-milks", "breads", "spreads", "soups",
    "sausages", "meat-alternatives", "nut-butters", "fruit-juices", "biscuits", "breakfast-cereals", "yogurts", "cheeses", "pasta-sauces",
]
PAGE_SIZE = 100
PAGES = 1
NUTRIMENTS = [
    "energy-kcal_100g", "fat_100g", "saturated-fat_100g", "carbohydrates_100g", "sugars_100g",
    "proteins_100g", "fiber_100g", "salt_100g", "sodium_100g", "cholesterol_100g",
]
FIELDS = ",".join([
    "_id", "code", "product_name", "brands", "categories_tags", "labels_tags", "origins_tags", "allergens_tags",
    "ingredients_tags", "traces_tags", "nova_group", "nutriscore_grade", "nutrition_grades", "nutriments",
    "ingredients_text", "image_url", "serving_size", "additives_tags", "ecoscore_grade", "packaging_tags",
    "last_modified_t",
])


def to_document(product: dict) -> dict:
    """Same mapping as migrate_off.js."""
    nutriments = product.get("nutriments") or {}
    return {
        "product_id": product.get("_id") or product.get("code"),
        "product_name": product.get("product_name") or "Unknown",
        "brands": product["brands"].split(",") if product.get("brands") else [],
        "categories_tags": product.get("categories_tags") or [],
        "labels_tags": product.get("labels_tags") or [],
        "origins_tags": product.get("origins_tags") or [],
        "barcode": product.get("code") or "Unknown",
        "allergens_tags": product.get("allergens_tags") or [],
        "ingredients_tags": product.get("ingredients_tags") or [],
        "traces_tags": product.get("traces_tags") or [],
        "dietary_restrictions_tags": product.get("labels_tags") or [],
        "nova_group": product.get("nova_group") or None,
        "nutriscore_grade": product.get("nutriscore_grade") or "Unknown",
        "nutriments": {key: nutriments.get(key) or None for key in NUTRIMENTS},
        "nutrition_grades": product.get("nutrition_grades") or product.get("nutriscore_grade") or "Unknown",
        "ingredients_text": product.get("ingredients_text") or "Unknown",
        "image_url": product.get("image_url") or "",
        "serving_size": product.get("serving_size") or "Unknown",
        "additives_tags": product.get("additives_tags") or [],
        "ecoscore_grade": product.get("ecoscore_grade") or "Unknown",
        "packaging_tags": product.get("packaging_tags") or [],
        "last_modified_t": product.get("last_modified_t") or None,
        "user_reviews": [],
        "compatibility_score": None,
        "alternative_products": [],
        "user_contributions": [],
        "recall_alerts": [],
    }


def get(url: str, params: dict | None = None) -> dict | None:
    for attempt in range(6):  # OFF often answers 503 under load
        try:
            response = requests.get(url, params=params, headers=HEADERS, timeout=60)
            if response.status_code == 200:
                return response.json()
            print(f"  HTTP {response.status_code}, retrying")
        except requests.RequestException as error:
            print(f"  {error}, retrying")
        time.sleep(10 * (attempt + 1))
    return None


def usable(product: dict) -> bool:
    return bool(product.get("product_name") and product.get("image_url") and product.get("ingredients_text"))


def main() -> None:
    db = get_mongo_db()
    products: dict[str, dict] = {}

    test_images = Path("utils/test_images/Working Images")
    for image in sorted(test_images.iterdir()):
        barcode = scan_barcode(image.read_bytes())
        print(f"{image.name}: barcode {barcode}")
        if not barcode:
            continue
        data = get(PRODUCT_URL.format(barcode), {"fields": FIELDS})
        if data and data.get("product"):
            product = data["product"]
            product.setdefault("code", barcode)
            products[product.get("code")] = product
        time.sleep(1)

    for category in CATEGORIES:
        for page in range(1, PAGES + 1):
            print(f"Fetching {category} page {page}")
            data = get(SEARCH_URL, {
                "categories_tags_en": category,
                "countries_tags_en": "united-kingdom",
                "fields": FIELDS,
                "page_size": PAGE_SIZE,
                "page": page,
                "sort_by": "unique_scans_n",
            })
            for product in (data or {}).get("products", []):
                if usable(product):
                    products.setdefault(product["code"], product)
            time.sleep(7)  # OFF allows about 10 search requests a minute

    db[PRODUCTS].drop()
    db[PRODUCTS].insert_many([to_document(product) for product in products.values()])
    for field in ["product_id", "barcode", "product_name", "dietary_restrictions_tags", "allergens_tags"]:
        db[PRODUCTS].create_index(field)
    ensure_indexes(db)
    print(f"Wrote {len(products)} products")


if __name__ == "__main__":
    main()
