"""A small, made-up product set in the shape migrate_off.js produces."""


def product(product_id, name, *, ingredients=(), allergens=(), labels=(), text="", brands=("Test Brand",), **extra):
    return {
        "product_id": product_id,
        "product_name": name,
        "brands": list(brands),
        "ingredients_tags": [f"en:{tag}" for tag in ingredients],
        "allergens_tags": [f"en:{tag}" for tag in allergens],
        "dietary_restrictions_tags": [f"en:{tag}" for tag in labels],
        "labels_tags": [f"en:{tag}" for tag in labels],
        "ingredients_text": text or ", ".join(ingredients) or "Unknown",
        "categories_tags": extra.pop("categories", []),
        "nutriscore_grade": extra.pop("nutriscore", "Unknown"),
        "nova_group": extra.pop("nova", None),
        "nutriments": {"energy-kcal_100g": 100, "sugars_100g": 5.0, "salt_100g": None},
        "image_url": "",
        **extra,
    }


OAT_MILK = product("1000000000001", "Oat Milk Barista", ingredients=["water", "oats", "rapeseed-oil"],
                   labels=["vegan", "vegetarian"], categories=["en:plant-based-milks"], nutriscore="b")
WHOLE_MILK = product("1000000000002", "Whole Milk", ingredients=["milk"], allergens=["milk"],
                     categories=["en:milks"], nutriscore="a")
PEANUT_BUTTER = product("1000000000003", "Smooth Peanut Butter", ingredients=["peanut", "salt"],
                        allergens=["peanuts"], labels=["vegan"], categories=["en:spreads"], nutriscore="c")
PORK_SAUSAGES = product("1000000000004", "Pork Sausages", ingredients=["pork", "water", "wheat-flour", "salt"],
                        allergens=["gluten"], categories=["en:sausages"], nutriscore="d")
VEGGIE_SAUSAGES = product("1000000000005", "Vegetarian Sausages", ingredients=["soya", "water", "onion"],
                          allergens=["soybeans"], labels=["vegetarian"], categories=["en:sausages"])
BREAD = product("1000000000006", "Wholemeal Bread", ingredients=["wheat-flour", "wheat", "water", "yeast"],
                allergens=["gluten"], labels=["vegan"], categories=["en:breads"], nutriscore="a")
GRAHAM = product("1000000000007", "Graham Crackers", ingredients=["wheat-flour", "sugar", "honey"],
                 allergens=["gluten"], categories=["en:biscuits"])
MUSHROOM_SOUP = product("1000000000008", "Cream of Mushroom Soup",
                        ingredients=["water", "mushroom", "cream", "onion-powder"], allergens=["milk"],
                        text="Water, mushrooms (12%), cream (milk), onion powder", categories=["en:soups"])
CRISPS = product("1000000000009", "Ready Salted Crisps", ingredients=["potato", "sunflower-oil", "salt"],
                 categories=["en:crisps"], nutriscore="d")
CHOC_SPREAD = product("1000000000010", "Hazelnut Chocolate Spread",
                      ingredients=["sugar", "palm-oil", "hazelnut", "cocoa", "milk"], allergens=["nuts", "milk"],
                      categories=["en:spreads"], nutriscore="e")
PRAWN_CRISPS = product("1000000000011", "Prawn Cocktail Crisps", ingredients=["potato", "sunflower-oil", "flavouring"],
                       categories=["en:crisps"])
EGGPLANT_DIP = product("1000000000012", "Smoky Eggplant Dip", ingredients=["aubergine", "tahini", "lemon-juice"],
                       labels=["vegan"], categories=["en:dips"])
TOFU = product("1000000000013", "Firm Tofu", ingredients=["soybean", "water"], allergens=["soybeans"],
               labels=["vegan"], categories=["en:tofu"])
APPLE_JUICE = product("1000000000014", "Cloudy Apple Juice", ingredients=["apple"], labels=["vegan"],
                      categories=["en:juices"], nutriscore="c")
# Real barcodes from utils/test_images; the Lindt one is stored without its leading zeros
KITKAT = product("6009188002213", "KitKat 4 Finger", ingredients=["sugar", "wheat-flour", "milk", "cocoa-butter"],
                 allergens=["gluten", "milk"], categories=["en:chocolate-bars"], nutriscore="e", brands=("Nestle",))
LINDT = product("9542016159", "Lindor Caramel Truffles", ingredients=["sugar", "milk", "cocoa-butter"],
                allergens=["milk"], categories=["en:chocolates"], brands=("Lindt",))

PRODUCTS = [
    OAT_MILK, WHOLE_MILK, PEANUT_BUTTER, PORK_SAUSAGES, VEGGIE_SAUSAGES, BREAD, GRAHAM, MUSHROOM_SOUP, CRISPS,
    CHOC_SPREAD, PRAWN_CRISPS, EGGPLANT_DIP, TOFU, APPLE_JUICE, KITKAT, LINDT,
]
