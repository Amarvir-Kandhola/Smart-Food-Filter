from datetime import datetime

from tests import fixtures as f
from tests.conftest import interact, set_preferences

FOODS = "/api/v1/foods"


def names(products):
    return {product["product_name"] for product in products}


def test_search_by_name_is_case_insensitive_and_escaped(client, products):
    assert names(client.get(f"{FOODS}/search", params={"name": "CRISPS"}).json()["products"]) == {
        "Ready Salted Crisps",
        "Prawn Cocktail Crisps",
    }
    # Regex characters are literal, not a pattern (this used to match everything or error)
    assert client.get(f"{FOODS}/search", params={"name": ".*("}).json()["products"] == []


def test_search_by_barcode_ingredient_and_allergen(client, products):
    by_barcode = client.get(f"{FOODS}/search", params={"barcode": f.TOFU["product_id"]}).json()["products"]
    assert names(by_barcode) == {"Firm Tofu"}
    by_padded_barcode = client.get(f"{FOODS}/search", params={"barcode": "0009542016159"}).json()["products"]
    assert names(by_padded_barcode) == {"Lindor Caramel Truffles"}

    by_ingredient = client.get(f"{FOODS}/search", params={"ingredients": "aubergine, apple"}).json()["products"]
    assert names(by_ingredient) == {"Smoky Eggplant Dip", "Cloudy Apple Juice"}

    by_allergen = client.get(f"{FOODS}/search", params={"allergens": "soy"}).json()["products"]
    assert names(by_allergen) == {"Firm Tofu", "Vegetarian Sausages"}


def test_search_results_are_cards(client, products):
    card = client.get(f"{FOODS}/search", params={"barcode": f.KITKAT["product_id"]}).json()["products"][0]
    assert card == {
        "product_id": "6009188002213",
        "product_name": "KitKat 4 Finger",
        "brands": "Nestle",
        "nutriscore_grade": "e",
        "nova_group": None,
        "image_url": None,
        "allergens": ["en:gluten", "en:milk"],
    }


def test_browse_pagination(client, products):
    first = client.get("/api/v1/browse/foods/", params={"limit": 10}).json()
    assert first["count"] == 10 and first["has_more"] is True
    second = client.get("/api/v1/browse/foods/", params={"limit": 10, "skip": 10}).json()
    assert second["count"] == len(products) - 10 and second["has_more"] is False
    assert not names(first["products"]) & names(second["products"])


def test_product_detail(client, products):
    detail = client.get(f"{FOODS}/{f.MUSHROOM_SOUP['product_id']}").json()
    assert detail["product_name"] == "Cream of Mushroom Soup"
    assert detail["ingredients_text"].startswith("Water, mushrooms")
    assert detail["nutriments"] == {"energy-kcal_100g": 100, "sugars_100g": 5.0}  # nulls dropped
    assert detail["nutriscore_grade"] is None  # "Unknown" in the database
    missing = client.get(f"{FOODS}/0000000000000")
    assert missing.status_code == 404  # used to be turned into a 500
    assert missing.json()["detail"] == "Food item not found"


def test_check_food_item(client, register, products):
    user_id, headers = register("alice")
    set_preferences(client, user_id, headers, dietary_restrictions=["vegan"], allergens=["milk"],
                    disliked_ingredients=["mushrooms"])
    url = f"{FOODS}/{f.MUSHROOM_SOUP['product_id']}/check"
    result = client.get(url, params={"user_id": user_id}, headers=headers).json()
    assert result["is_suitable"] is False
    assert result["allergen_violations"] == ["milk"]
    assert "cream" in result["restriction_violations"]
    assert result["disliked_violations"] == ["mushrooms"]

    ok = client.get(f"{FOODS}/{f.OAT_MILK['product_id']}/check", params={"user_id": user_id}, headers=headers).json()
    assert ok["is_suitable"] is True
    assert ok["allergen_violations"] == [] and ok["restriction_violations"] == []

    assert client.get(url, params={"user_id": user_id}).status_code == 401


def test_preference_recommendations_are_suitable(client, register, products):
    user_id, headers = register("alice")
    set_preferences(client, user_id, headers, dietary_restrictions=["vegan"], allergens=["soy", "peanuts"])
    body = client.get(f"{FOODS}/recommendations", params={"user_id": user_id, "top_n": 50}, headers=headers).json()
    assert names(body["recommendations"]) == {"Oat Milk Barista", "Wholemeal Bread", "Smoky Eggplant Dip",
                                               "Cloudy Apple Juice", "Ready Salted Crisps", "Prawn Cocktail Crisps"}
    assert body["count"] == 6 and body["requested_count"] == 50


def test_viewed_is_recorded_once(client, register, products, mongo_db):
    user_id, headers = register("alice")
    product_id = f.TOFU["product_id"]
    first = interact(client, headers, product_id, "viewed")
    second = interact(client, headers, product_id, "viewed")
    assert first["active"] and second["active"]  # used to toggle off on the second view
    assert mongo_db.user_interactions.count_documents({"user_id": user_id, "interaction_type": "viewed"}) == 1


def test_like_toggles_and_replaces_dislike(client, register, products):
    _, headers = register("alice")
    product_id = f.TOFU["product_id"]
    assert interact(client, headers, product_id, "disliked")["state"]["disliked"] is True
    liked = interact(client, headers, product_id, "liked")
    assert liked["state"] == {"viewed": False, "liked": True, "disliked": False, "added_to_favorites": False}
    unliked = interact(client, headers, product_id, "liked")
    assert unliked["active"] is False and unliked["state"]["liked"] is False


def test_interaction_with_unknown_product_or_type(client, register, products):
    _, headers = register("alice")
    unknown = client.post("/api/v1/interactions/", json={"product_id": "123", "interaction_type": "liked"},
                          headers=headers)
    assert unknown.status_code == 404
    bad_type = client.post("/api/v1/interactions/", json={"product_id": f.TOFU["product_id"],
                                                          "interaction_type": "loved"}, headers=headers)
    assert bad_type.status_code == 422


def test_list_and_delete_interactions(client, register, products):
    user_id, headers = register("alice")
    _, bob_headers = register("bob")
    assert client.get(f"/api/v1/interactions/{user_id}", headers=headers).json()["interactions"] == []

    interact(client, headers, f.TOFU["product_id"], "liked")
    interact(client, headers, f.CRISPS["product_id"], "viewed")
    body = client.get(f"/api/v1/interactions/{user_id}", headers=headers).json()
    assert body["total_interactions"] == 2
    assert body["interaction_counts"] == {"viewed": 1, "liked": 1, "disliked": 0, "added_to_favorites": 0}
    newest = body["interactions"][0]
    assert newest["product_name"] == "Ready Salted Crisps"  # newest first
    assert datetime.fromisoformat(newest["timestamp"]).tzinfo is not None  # UTC, not naive

    assert client.delete(f"/api/v1/interactions/{newest['_id']}", headers=bob_headers).status_code == 404
    assert client.delete(f"/api/v1/interactions/{newest['_id']}", headers=headers).status_code == 200
    assert client.delete("/api/v1/interactions/not-an-id", headers=headers).status_code == 400
    assert client.get(f"/api/v1/interactions/{user_id}", headers=headers).json()["total_interactions"] == 1
