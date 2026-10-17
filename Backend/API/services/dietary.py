"""Dietary rules shared by the suitability check and every recommender.

Products use Open Food Facts tags ("en:milk", "en:vegan", ...). Users store plain
words ("milk", "vegan"). This module maps between the two and decides whether a
product breaks a user's dietary restrictions, allergens or disliked ingredients.
"""
import re
from dataclasses import dataclass, field
from functools import lru_cache

# ---------------------------------------------------------------------------
# Dietary restrictions
# ---------------------------------------------------------------------------

DIETARY_RESTRICTIONS = [
    "vegetarian",
    "vegan",
    "pescatarian",
    "gluten-free",
    "dairy-free",
    "nut-free",
    "kosher",
    "halal",
    "keto",
    "paleo",
    "no-palm-oil",
]

# Labels that mark a product as compliant ("dietary_restrictions_tags" holds the OFF labels)
DIET_LABELS = {
    "vegetarian": ["en:vegetarian"],
    "vegan": ["en:vegan"],
    "gluten-free": ["en:no-gluten", "en:gluten-free"],
    "dairy-free": ["en:no-lactose", "en:lactose-free", "en:no-milk"],
    "kosher": ["en:kosher"],
    "halal": ["en:halal"],
    "keto": ["en:keto"],
    "paleo": ["en:paleo"],
    "no-palm-oil": ["en:no-palm-oil", "en:palm-oil-free"],
}

# Labels for these are not trusted on their own, so ingredients are always checked
ALWAYS_CHECK_INGREDIENTS = {"halal", "kosher", "keto", "paleo"}

# Ingredient tags that break each restriction
RESTRICTED_INGREDIENTS = {
    "vegan": ["en:milk", "en:cheese", "en:butter", "en:yogurt", "en:honey", "en:egg", "en:gelatin", "en:casein",
              "en:whey", "en:meat", "en:chicken", "en:pork", "en:beef", "en:fish", "en:seafood", "en:cream",
              "en:dairy", "en:rennet", "en:bacon", "en:ham", "en:steak"],
    "vegetarian": ["en:meat", "en:chicken", "en:pork", "en:beef", "en:fish", "en:seafood", "en:gelatin",
                   "en:rennet"],
    "pescatarian": ["en:meat", "en:chicken", "en:pork", "en:beef"],
    "gluten-free": ["en:wheat", "en:barley", "en:rye", "en:malt", "en:triticale", "en:gluten", "en:semolina",
                    "en:durum-wheat", "en:durum-wheat-semolina"],
    "dairy-free": ["en:milk", "en:cheese", "en:butter", "en:yogurt", "en:casein", "en:whey", "en:cream",
                   "en:dairy", "en:lactose"],
    "nut-free": ["en:nut", "en:peanut", "en:almond", "en:hazelnut", "en:walnut", "en:cashew-nut",
                 "en:pistachio-nut", "en:pecan-nut"],
    "kosher": ["en:pork", "en:gelatin", "en:shellfish", "en:crustacean", "en:improperly-slaughtered-meat"],
    "halal": ["en:pork", "en:gelatin", "en:alcohol", "en:non-halal-meat"],
    "keto": ["en:wheat", "en:rice", "en:oats", "en:corn", "en:barley", "en:sugar", "en:honey", "en:maple-syrup",
             "en:potato", "en:sweet-potato", "en:yam", "en:parsnip", "en:beans", "en:lentils", "en:chickpeas",
             "en:soy", "en:banana", "en:apple", "en:grape", "en:mango"],
    "paleo": ["en:wheat", "en:rice", "en:corn", "en:oats", "en:barley", "en:rye", "en:beans", "en:lentils",
              "en:soy", "en:peanut", "en:milk", "en:cheese", "en:butter", "en:yogurt", "en:sugar",
              "en:high-fructose-corn-syrup", "en:aspartame", "en:vegetable-oil", "en:canola-oil",
              "en:soybean-oil", "en:beer", "en:wine", "en:spirits"],
    "no-palm-oil": ["en:palm-oil", "en:palm-fat", "en:palm-kernel-oil", "en:palm-kernel-fat"],
}

# Allergen tags that break a restriction (e.g. a product declaring milk is not vegan)
RESTRICTION_ALLERGENS = {
    "vegan": ["en:milk", "en:eggs", "en:fish", "en:crustaceans", "en:molluscs"],
    "vegetarian": ["en:fish", "en:crustaceans", "en:molluscs"],
    "gluten-free": ["en:gluten"],
    "dairy-free": ["en:milk"],
    "nut-free": ["en:nuts", "en:peanuts"],
}

# Words in a product's name that suggest it breaks a restriction
RESTRICTED_TITLE_TERMS = {
    "vegan": ["milk", "cheese", "butter", "yogurt", "honey", "egg", "gelatin", "casein", "whey", "meat",
              "chicken", "pork", "beef", "fish", "seafood", "cream", "dairy", "rennet", "bacon", "ham", "steak",
              "sausage", "burger"],
    "vegetarian": ["meat", "chicken", "pork", "beef", "fish", "seafood", "gelatin", "rennet", "bacon", "ham",
                   "sausage", "burger"],
    "pescatarian": ["meat", "chicken", "pork", "beef", "bacon", "ham", "steak", "burger"],
    "gluten-free": ["wheat", "barley", "rye", "malt", "triticale", "gluten", "semolina", "durum", "pasta",
                    "bread", "flour"],
    "dairy-free": ["milk", "cheese", "butter", "yogurt", "cream", "dairy"],
    "nut-free": ["nut", "peanut", "almond", "hazelnut", "walnut", "cashew", "pistachio", "pecan", "praline"],
    "kosher": ["pork", "gelatin", "shellfish", "crustacean", "bacon", "ham"],
    "halal": ["pork", "gelatin", "alcohol", "wine", "beer", "spirits", "bacon", "ham"],
    "keto": ["sugar", "sweet", "candy", "chocolate", "soda", "bread", "pasta", "rice", "cereal", "wheat",
             "potato", "chips"],
    "paleo": ["dairy", "grain", "cereal", "pasta", "bread", "processed", "candy", "soda", "sugar", "syrup"],
    "no-palm-oil": ["palm oil"],
}

# A name containing the term is acceptable when it also contains one of these phrases
CONTEXTUAL_TERMS = {
    "sausage": {
        "vegan": ["vegan sausage", "plant-based sausage", "vegetable sausage", "vegetarian sausage",
                  "meatless sausage"],
        "vegetarian": ["vegetarian sausage", "veggie sausage", "plant-based sausage", "meatless sausage",
                       "vegan sausage"],
    },
    "burger": {
        "vegan": ["vegan burger", "plant-based burger", "vegetable burger", "vegetarian burger",
                  "meatless burger"],
        "vegetarian": ["vegetarian burger", "veggie burger", "plant-based burger", "meatless burger",
                       "vegan burger"],
    },
    "milk": {
        "vegan": ["almond milk", "soy milk", "oat milk", "coconut milk", "cashew milk", "rice milk",
                  "plant milk", "plant-based milk"],
        "dairy-free": ["almond milk", "soy milk", "oat milk", "coconut milk", "cashew milk", "rice milk",
                       "plant milk", "plant-based milk"],
    },
    "cheese": {
        "vegan": ["vegan cheese", "plant-based cheese", "non-dairy cheese", "dairy-free cheese"],
        "dairy-free": ["vegan cheese", "plant-based cheese", "non-dairy cheese", "dairy-free cheese"],
    },
    "yogurt": {
        "vegan": ["vegan yogurt", "plant-based yogurt", "non-dairy yogurt", "soy yogurt", "coconut yogurt",
                  "almond yogurt"],
        "dairy-free": ["vegan yogurt", "plant-based yogurt", "non-dairy yogurt", "soy yogurt",
                       "coconut yogurt", "almond yogurt"],
    },
    "butter": {
        "vegan": ["peanut butter", "almond butter", "cocoa butter", "nut butter", "vegan butter"],
        "dairy-free": ["peanut butter", "almond butter", "cocoa butter", "nut butter", "vegan butter"],
    },
}

# ---------------------------------------------------------------------------
# Allergens
# ---------------------------------------------------------------------------


@dataclass(frozen=True)
class Allergen:
    tags: tuple[str, ...]  # values in a product's allergens_tags
    ingredients: tuple[str, ...] = ()  # values in a product's ingredients_tags
    title_terms: tuple[str, ...] = ()  # words in a product's name


_NUTS = Allergen(
    tags=("en:nuts",),
    ingredients=("en:nut", "en:almond", "en:hazelnut", "en:walnut", "en:cashew-nut", "en:pistachio-nut",
                 "en:pecan-nut", "en:macadamia-nut", "en:brazil-nut"),
    title_terms=("nut", "almond", "pecan", "walnut", "cashew", "pistachio", "hazelnut", "praline"),
)

ALLERGENS = {
    "peanuts": Allergen(("en:peanuts",), ("en:peanut",), ("peanut",)),
    "tree nuts": _NUTS,
    "nuts": _NUTS,
    "milk": Allergen(("en:milk",), ("en:milk", "en:cream", "en:butter", "en:cheese", "en:whey", "en:lactose"),
                     ("milk", "dairy", "cheese", "butter", "cream", "yogurt")),
    "eggs": Allergen(("en:eggs",), ("en:egg", "en:egg-yolk", "en:egg-white", "en:whole-egg"),
                     ("egg", "omelet", "omelette", "mayonnaise")),
    # Open Food Facts has no separate wheat allergen: wheat is declared as gluten
    "wheat": Allergen(("en:gluten",), ("en:wheat", "en:wheat-flour"), ("wheat", "bread", "pasta", "flour")),
    "gluten": Allergen(("en:gluten",), ("en:wheat", "en:barley", "en:rye", "en:gluten"),
                       ("gluten", "wheat", "barley", "rye", "bread", "pasta")),
    "soy": Allergen(("en:soybeans",), ("en:soya", "en:soybean", "en:soy"), ("soy", "soya", "tofu", "edamame")),
    "fish": Allergen(("en:fish",), ("en:fish",), ("fish", "salmon", "tuna", "cod", "tilapia", "sardine", "anchovy")),
    "shellfish": Allergen(("en:crustaceans", "en:molluscs"), ("en:crustacean", "en:mollusc", "en:shrimp", "en:prawn"),
                          ("shellfish", "shrimp", "crab", "lobster", "prawn", "scallop", "mussel", "clam", "oyster")),
}

COMMON_ALLERGENS = ["peanuts", "tree nuts", "milk", "eggs", "wheat", "gluten", "soy", "fish", "shellfish"]


def slugify(term: str) -> str:
    """'Brussels Sprouts' -> 'brussels-sprouts', matching Open Food Facts tag style."""
    return re.sub(r"[^a-z0-9]+", "-", term.strip().lower()).strip("-")


def allergen_info(name: str) -> Allergen:
    name = name.strip().lower()
    if name.startswith("en:"):
        name = name[3:].replace("-", " ")
    if name in ALLERGENS:
        return ALLERGENS[name]
    slug = slugify(name)
    return Allergen(tags=(f"en:{slug}",), ingredients=(f"en:{slug}",), title_terms=(name,))


def allergen_tags(names: list[str]) -> list[str]:
    """Allergen tags for a list of user allergens, without duplicates."""
    tags = []
    for name in names:
        for tag in allergen_info(name).tags:
            if tag not in tags:
                tags.append(tag)
    return tags


# ---------------------------------------------------------------------------
# Matching helpers
# ---------------------------------------------------------------------------


def _word_forms(term: str) -> set[str]:
    """Singular and plural forms of a term ('egg' -> {'egg', 'eggs'}, 'cherries' -> {'cherry', ...})."""
    term = term.strip().lower()
    if term.endswith("ies"):
        singular = term[:-3] + "y"
    elif term.endswith(("oes", "ches", "shes", "xes", "sses")):
        singular = term[:-2]
    elif term.endswith("s") and not term.endswith("ss"):
        singular = term[:-1]
    else:
        singular = term
    forms = {term, singular, singular + "s", singular + "es"}
    if singular.endswith("y"):
        forms.add(singular[:-1] + "ies")
    return forms


@lru_cache(maxsize=4096)
def term_pattern(term: str) -> re.Pattern:
    """Whole-word pattern for a term and its plural, so 'ham' does not match 'graham'."""
    forms = sorted(_word_forms(term), key=len, reverse=True)
    return re.compile(r"(?<![a-z0-9])(?:" + "|".join(map(re.escape, forms)) + r")(?![a-z0-9])")


def contains_term(text: str, term: str) -> bool:
    return bool(text) and term_pattern(term).search(text) is not None


def _tag_matches_term(tag: str, term: str) -> bool:
    """'en:spring-onion' matches 'onion'; 'en:brussels-sprouts' matches 'brussels sprouts'."""
    name = tag.split(":", 1)[-1]
    forms = {slugify(form) for form in _word_forms(term)}
    if name in forms:
        return True
    parts = name.split("-")
    return any(
        parts[i:i + len(form.split("-"))] == form.split("-")
        for form in forms
        for i in range(len(parts))
    )


# ---------------------------------------------------------------------------
# Product checks
# ---------------------------------------------------------------------------

# Fields check_product() reads; use as (part of) a Mongo projection
CHECK_FIELDS = {
    "product_name": 1,
    "ingredients_text": 1,
    "ingredients_tags": 1,
    "allergens_tags": 1,
    "dietary_restrictions_tags": 1,
    "labels_tags": 1,
    "traces_tags": 1,
}


def normalize_preferences(preferences: dict | None) -> dict:
    preferences = preferences or {}
    return {
        key: [str(item).strip().lower() for item in (preferences.get(key) or []) if str(item).strip()]
        for key in ("dietary_restrictions", "allergens", "disliked_ingredients")
    }


@dataclass
class SuitabilityResult:
    allergen_violations: list[str] = field(default_factory=list)
    restriction_violations: list[str] = field(default_factory=list)
    disliked_violations: list[str] = field(default_factory=list)
    # "May contain traces of" one of the user's allergens: a warning, not a violation
    trace_warnings: list[str] = field(default_factory=list)

    @property
    def is_suitable(self) -> bool:
        return not (self.allergen_violations or self.restriction_violations or self.disliked_violations)


def _text(value) -> str:
    if not isinstance(value, str) or value.strip().lower() == "unknown":
        return ""
    return value.lower()


def _tags(value) -> set[str]:
    return {tag.lower() for tag in value if isinstance(tag, str)} if isinstance(value, list) else set()


def _add(items: list[str], item: str) -> None:
    if item not in items:
        items.append(item)


def _title_mentions(title: str, term: str, ingredients_text: str, exceptions: list[str]) -> bool:
    """True if the name contains the term and it is not part of an accepted phrase ('almond milk')."""
    if not contains_term(title, term):
        return False
    return not any(phrase in title or phrase in ingredients_text for phrase in exceptions)


def _all_exceptions(term: str) -> list[str]:
    return [phrase for phrases in CONTEXTUAL_TERMS.get(term, {}).values() for phrase in phrases]


def check_product(product: dict, preferences: dict | None) -> SuitabilityResult:
    """Check one product document against a user's preferences."""
    prefs = normalize_preferences(preferences)
    title = _text(product.get("product_name"))
    ingredients_text = _text(product.get("ingredients_text"))
    ingredient_tags = _tags(product.get("ingredients_tags"))
    product_allergens = _tags(product.get("allergens_tags"))
    traces = _tags(product.get("traces_tags"))
    labels = _tags(product.get("dietary_restrictions_tags")) | _tags(product.get("labels_tags"))
    result = SuitabilityResult()

    for restriction in prefs["dietary_restrictions"]:
        labelled = any(label in labels for label in DIET_LABELS.get(restriction, []))
        if labelled and restriction not in ALWAYS_CHECK_INGREDIENTS:
            continue

        for tag in RESTRICTED_INGREDIENTS.get(restriction, []):
            if tag in ingredient_tags or tag in product_allergens:
                _add(result.restriction_violations, tag.split(":", 1)[1])

        for tag in RESTRICTION_ALLERGENS.get(restriction, []):
            if tag in product_allergens:
                _add(result.restriction_violations, tag.split(":", 1)[1])

        for term in RESTRICTED_TITLE_TERMS.get(restriction, []):
            exceptions = CONTEXTUAL_TERMS.get(term, {}).get(restriction, [])
            if _title_mentions(title, term, ingredients_text, exceptions):
                _add(result.restriction_violations, term)

    for name in prefs["allergens"]:
        info = allergen_info(name)
        if (
            any(tag in product_allergens for tag in info.tags)
            or any(tag in ingredient_tags for tag in info.ingredients)
            or any(_title_mentions(title, term, ingredients_text, _all_exceptions(term)) for term in info.title_terms)
        ):
            _add(result.allergen_violations, name)
        elif any(tag in traces for tag in info.tags):
            _add(result.trace_warnings, name)

    for disliked in prefs["disliked_ingredients"]:
        if (
            any(_tag_matches_term(tag, disliked) for tag in ingredient_tags)
            or contains_term(ingredients_text, disliked)
            or contains_term(title, disliked)
        ):
            _add(result.disliked_violations, disliked)

    return result


def is_suitable(product: dict, preferences: dict | None) -> bool:
    return check_product(product, preferences).is_suitable


def filter_suitable(products: list[dict], preferences: dict | None) -> list[dict]:
    """Keep only products that pass check_product, preserving order."""
    prefs = normalize_preferences(preferences)
    if not any(prefs.values()):
        return list(products)
    return [product for product in products if check_product(product, prefs).is_suitable]


def build_recommendation_filter(preferences: dict | None) -> dict:
    """Mongo filter that pre-selects products likely to suit the user.

    It only uses tags, so results still go through check_product() afterwards.
    """
    prefs = normalize_preferences(preferences)
    query: dict = {}

    if prefs["allergens"]:
        query["allergens_tags"] = {"$nin": allergen_tags(prefs["allergens"])}

    excluded_ingredients = [f"en:{slugify(item)}" for item in prefs["disliked_ingredients"]]
    for restriction in prefs["dietary_restrictions"]:
        excluded_ingredients.extend(RESTRICTED_INGREDIENTS.get(restriction, []))
    if excluded_ingredients:
        query["ingredients_tags"] = {"$nin": sorted(set(excluded_ingredients))}

    labels = [label for restriction in prefs["dietary_restrictions"] for label in DIET_LABELS.get(restriction, [])]
    if labels:
        query["dietary_restrictions_tags"] = {"$in": labels}

    return query
