"""Shapes product documents from Mongo into the JSON the frontend uses."""
from pymongo.database import Database

from database.mongo import PRODUCTS
from services.dietary import CHECK_FIELDS

# Fields shown on product cards
CARD_FIELDS = {
    "_id": 0,
    "product_id": 1,
    "product_name": 1,
    "brands": 1,
    "nutriscore_grade": 1,
    "nova_group": 1,
    "image_url": 1,
    "allergens_tags": 1,
}

# Card fields plus everything the dietary check needs
CARD_AND_CHECK_FIELDS = {**CARD_FIELDS, **CHECK_FIELDS}

DETAIL_FIELDS = {
    **CARD_AND_CHECK_FIELDS,
    "ingredients_text": 1,
    "nutriments": 1,
    "traces_tags": 1,
    "categories_tags": 1,
    "serving_size": 1,
    "ecoscore_grade": 1,
}


def _known(value):
    """The migration stores "Unknown" for missing strings; treat that as missing."""
    if value is None:
        return None
    if isinstance(value, str) and value.strip().lower() in ("", "unknown"):
        return None
    return value


def _brands(value) -> str | None:
    if isinstance(value, list):
        value = ", ".join(brand.strip() for brand in value if isinstance(brand, str) and brand.strip())
    return _known(value)


def _grade(value) -> str | None:
    value = _known(value)
    return value.lower() if isinstance(value, str) and value.lower() in "abcde" and len(value) == 1 else None


def to_card(doc: dict) -> dict:
    return {
        "product_id": doc.get("product_id"),
        "product_name": _known(doc.get("product_name")) or "Unknown product",
        "brands": _brands(doc.get("brands")),
        "nutriscore_grade": _grade(doc.get("nutriscore_grade")),
        "nova_group": _known(doc.get("nova_group")),
        "image_url": _known(doc.get("image_url")),
        "allergens": [tag for tag in doc.get("allergens_tags") or [] if isinstance(tag, str)],
    }


def to_detail(doc: dict) -> dict:
    nutriments = {key: value for key, value in (doc.get("nutriments") or {}).items() if value is not None}
    return {
        **to_card(doc),
        "ingredients_text": _known(doc.get("ingredients_text")),
        "nutriments": nutriments,
        "traces": doc.get("traces_tags") or [],
        "categories": doc.get("categories_tags") or [],
        "labels": doc.get("dietary_restrictions_tags") or doc.get("labels_tags") or [],
        "serving_size": _known(doc.get("serving_size")),
        "ecoscore_grade": _grade(doc.get("ecoscore_grade")),
    }


def barcode_variants(code: str) -> list[str]:
    """Open Food Facts stores some barcodes with and some without leading zeros."""
    code = code.strip()
    variants = [code]
    if code.isdigit():
        for variant in (code.lstrip("0") or "0", code.zfill(13)):
            if variant not in variants:
                variants.append(variant)
    return variants


def find_product(db: Database, product_id: str, projection: dict) -> dict | None:
    return db[PRODUCTS].find_one({"product_id": {"$in": barcode_variants(product_id)}}, projection)


def fetch_products(db: Database, product_ids: list[str], projection: dict) -> list[dict]:
    """Fetch products by id, returned in the same order as product_ids (missing ones are skipped)."""
    if not product_ids:
        return []
    docs = db[PRODUCTS].find({"product_id": {"$in": list(product_ids)}}, {**projection, "product_id": 1})
    by_id = {doc["product_id"]: doc for doc in docs}
    return [by_id[product_id] for product_id in product_ids if product_id in by_id]
