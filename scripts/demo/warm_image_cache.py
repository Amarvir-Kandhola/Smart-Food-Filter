"""Pre-download the images of every product that suits the demo user into record_demo.py's image cache.

The "For your diet" recommender picks random products, so warm-up runs can't predict which images
it will show, and Open Food Facts can take ~10 s per image. Run in the demo backend container:
    python /repo/scripts/demo/warm_image_cache.py
"""
import hashlib
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

sys.path.insert(0, str(Path.cwd()))
from database.mongo import PRODUCTS, USERS, get_mongo_db  # noqa: E402
from services.dietary import check_product, normalize_preferences  # noqa: E402
from services.products import CARD_AND_CHECK_FIELDS  # noqa: E402

CACHE = Path("/work/image-cache")
HEADERS = {"User-Agent": "SmartFoodFilterDemo/1.0 (demo image cache)"}


def fetch(url: str) -> bool:
    path = CACHE / hashlib.sha1(url.encode()).hexdigest()  # same key as record_demo.serve_image
    if path.exists():
        return True
    try:
        response = requests.get(url, headers=HEADERS, timeout=90)
        if response.ok:
            path.write_bytes(response.content)
            return True
    except requests.RequestException:
        pass
    return False


def main() -> None:
    CACHE.mkdir(parents=True, exist_ok=True)
    db = get_mongo_db()
    preferences = normalize_preferences(db[USERS].find_one({"user_name": "alex"})["preferences"])
    urls = [
        product["image_url"]
        for product in db[PRODUCTS].find({"image_url": {"$ne": ""}}, {**CARD_AND_CHECK_FIELDS, "image_url": 1})
        if check_product(product, preferences).is_suitable
    ]
    print(f"{len(urls)} suitable products with images")
    with ThreadPoolExecutor(max_workers=8) as pool:
        done = sum(pool.map(fetch, urls))
    print(f"{done}/{len(urls)} cached")


if __name__ == "__main__":
    main()
