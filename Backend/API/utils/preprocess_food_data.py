"""Export each product's text (name, ingredients, categories, labels) to food_text_data.csv.

Run from Backend/API:  python -m utils.preprocess_food_data
Then build the vectors:  python -m utils.generate_tfidf_vectors
"""
import csv
import logging

from config import settings
from database.mongo import PRODUCTS, get_mongo_db
from services.tfidf import TEXT_FILE

logger = logging.getLogger(__name__)

FIELDS = {
    "_id": 0,
    "product_id": 1,
    "product_name": 1,
    "ingredients_tags": 1,
    "categories_tags": 1,
    "dietary_restrictions_tags": 1,
    "ingredients_text": 1,
}


def _words(value) -> str:
    if isinstance(value, list):
        return " ".join(item for item in value if isinstance(item, str))
    return value if isinstance(value, str) else ""


def product_text(doc: dict) -> str:
    parts = [
        _words(doc.get("product_name")),
        _words(doc.get("ingredients_tags")),
        _words(doc.get("categories_tags")),
        _words(doc.get("dietary_restrictions_tags")),
        _words(doc.get("ingredients_text")),
    ]
    return " ".join(part for part in parts if part)


def main() -> None:
    output = settings.data_dir / TEXT_FILE
    output.parent.mkdir(parents=True, exist_ok=True)
    count = 0
    # Written row by row: the full product set does not fit comfortably in memory
    with open(output, "w", newline="", encoding="utf-8") as file:
        writer = csv.writer(file)
        writer.writerow(["food_id", "product_name", "text"])
        for doc in get_mongo_db()[PRODUCTS].find({}, FIELDS, batch_size=5000):
            if doc.get("product_id") is None:
                continue
            writer.writerow([str(doc["product_id"]), _words(doc.get("product_name")), product_text(doc)])
            count += 1
            if count % 250_000 == 0:
                logger.info("Exported %d products...", count)
    logger.info("Saved %d products to %s", count, output)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    main()
