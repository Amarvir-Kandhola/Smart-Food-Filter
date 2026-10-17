import pytest

from services.dietary import (
    allergen_tags,
    build_recommendation_filter,
    check_product,
    contains_term,
    filter_suitable,
    normalize_preferences,
)
from tests import fixtures as f


def prefs(restrictions=(), allergens=(), disliked=()):
    return {
        "dietary_restrictions": list(restrictions),
        "allergens": list(allergens),
        "disliked_ingredients": list(disliked),
    }


@pytest.mark.parametrize(
    "text, term, expected",
    [
        ("graham crackers", "ham", False),
        ("honey roast ham", "ham", True),
        ("smoky eggplant dip", "egg", False),
        ("free range eggs", "egg", True),
        ("mushrooms (12%)", "mushroom", True),
        ("mushroom soup", "mushrooms", True),
        ("brussels sprouts", "brussels sprouts", True),
        ("cherry tomatoes", "tomato", True),
        ("berries", "berry", True),
        ("coconut water", "nut", False),
        ("", "milk", False),
    ],
)
def test_contains_term_matches_whole_words_and_plurals(text, term, expected):
    assert contains_term(text, term) is expected


def test_no_preferences_means_everything_is_suitable():
    assert check_product(f.PORK_SAUSAGES, prefs()).is_suitable
    assert check_product(f.PORK_SAUSAGES, None).is_suitable


def test_vegan_flags_animal_ingredients_and_allergens():
    result = check_product(f.WHOLE_MILK, prefs(["vegan"]))
    assert not result.is_suitable
    assert "milk" in result.restriction_violations


def test_vegan_label_makes_product_compliant():
    assert check_product(f.OAT_MILK, prefs(["vegan"])).is_suitable


def test_plant_milk_and_peanut_butter_are_not_dairy():
    almond_milk = {"product_name": "Unsweetened Almond Milk", "ingredients_tags": ["en:water", "en:almond"]}
    assert check_product(almond_milk, prefs(["vegan"])).is_suitable
    assert check_product(almond_milk, prefs(allergens=["milk"])).is_suitable
    assert check_product(f.PEANUT_BUTTER, prefs(allergens=["milk"])).is_suitable


def test_vegetarian_rejects_plain_sausages_but_not_vegetarian_ones():
    assert not check_product(f.PORK_SAUSAGES, prefs(["vegetarian"])).is_suitable
    assert check_product(f.VEGGIE_SAUSAGES, prefs(["vegetarian"])).is_suitable
    unlabelled = {"product_name": "Plant-Based Sausage Rolls", "ingredients_tags": ["en:pea-protein"]}
    assert check_product(unlabelled, prefs(["vegetarian"])).is_suitable


def test_substrings_do_not_cause_false_violations():
    assert check_product(f.GRAHAM, prefs(["vegetarian"])).is_suitable  # "graham" contains "ham"
    assert check_product(f.EGGPLANT_DIP, prefs(["vegan"])).is_suitable  # "eggplant" contains "egg"


def test_halal_always_checks_ingredients_even_when_labelled():
    labelled_with_gelatin = {
        "product_name": "Fruit Gums",
        "ingredients_tags": ["en:sugar", "en:gelatin"],
        "dietary_restrictions_tags": ["en:halal"],
    }
    result = check_product(labelled_with_gelatin, prefs(["halal"]))
    assert result.restriction_violations == ["gelatin"]


def test_gluten_free_uses_allergen_tags():
    result = check_product(f.BREAD, prefs(["gluten-free"]))
    assert "gluten" in result.restriction_violations


def test_dairy_free_and_nut_free_are_checked():
    assert not check_product(f.CHOC_SPREAD, prefs(["dairy-free"])).is_suitable
    assert not check_product(f.CHOC_SPREAD, prefs(["nut-free"])).is_suitable
    assert check_product(f.CRISPS, prefs(["dairy-free", "nut-free"])).is_suitable


def test_no_palm_oil():
    assert check_product(f.CHOC_SPREAD, prefs(["no-palm-oil"])).restriction_violations == ["palm-oil"]


@pytest.mark.parametrize(
    "product, allergen",
    [
        (f.TOFU, "soy"),  # Open Food Facts calls it en:soybeans
        (f.PRAWN_CRISPS, "shellfish"),  # only the name mentions prawn
        (f.CHOC_SPREAD, "tree nuts"),
        (f.KITKAT, "wheat"),  # wheat is declared as gluten
        (f.PEANUT_BUTTER, "peanuts"),
    ],
)
def test_allergens_use_open_food_facts_tags_and_names(product, allergen):
    assert check_product(product, prefs(allergens=[allergen])).allergen_violations == [allergen]


def test_traces_are_a_warning_not_a_violation():
    product = {"product_name": "Chocolate Wafer", "traces_tags": ["en:peanuts", "en:nuts"]}
    result = check_product(product, prefs(allergens=["peanuts", "milk"]))
    assert result.is_suitable
    assert result.trace_warnings == ["peanuts"]


def test_disliked_ingredients_match_tags_text_and_name():
    result = check_product(f.MUSHROOM_SOUP, prefs(disliked=["mushrooms", "onion", "olives"]))
    assert result.disliked_violations == ["mushrooms", "onion"]  # onion via en:onion-powder


def test_unknown_allergen_falls_back_to_a_tag():
    product = {"product_name": "Seeded Loaf", "allergens_tags": ["en:sesame-seeds"]}
    assert check_product(product, prefs(allergens=["sesame seeds"])).allergen_violations == ["sesame seeds"]


def test_filter_suitable_keeps_order():
    products = [f.WHOLE_MILK, f.OAT_MILK, f.TOFU, f.PORK_SAUSAGES]
    kept = filter_suitable(products, prefs(["vegan"], allergens=["soy"]))
    assert kept == [f.OAT_MILK]


def test_normalize_preferences_handles_none_and_case():
    assert normalize_preferences({"allergens": None, "dietary_restrictions": [" Vegan "]}) == prefs(["vegan"])


def test_allergen_tags_are_deduplicated():
    assert allergen_tags(["nuts", "tree nuts", "shellfish"]) == ["en:nuts", "en:crustaceans", "en:molluscs"]


def test_recommendation_filter():
    query = build_recommendation_filter(prefs(["vegan"], allergens=["milk"], disliked=["Brussels Sprouts"]))
    assert query["allergens_tags"] == {"$nin": ["en:milk"]}
    assert "en:brussels-sprouts" in query["ingredients_tags"]["$nin"]
    assert "en:honey" in query["ingredients_tags"]["$nin"]
    assert query["dietary_restrictions_tags"] == {"$in": ["en:vegan"]}
    assert build_recommendation_filter(prefs()) == {}
