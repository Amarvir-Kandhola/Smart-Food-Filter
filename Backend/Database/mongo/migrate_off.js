// Builds smart_food_db.new_products from the raw Open Food Facts dump.
//
// Prerequisite: the dump has been restored into the "off" database:
//   mongorestore --gzip --archive=openfoodfacts-mongodbdump.gz
//
// Run with:
//   mongosh Backend/Database/mongo/migrate_off.js
//
// This is the script from Figure 4.2 of the final report. The document shape is
// unchanged; inserts are batched because one insertOne per product is very slow
// over millions of documents.

const BATCH_SIZE = 1000;

// Switch to the raw database ("off")
const off = db.getSiblingDB("off");
const target = db.getSiblingDB("smart_food_db").new_products;

if (target.estimatedDocumentCount() > 0) {
    print("smart_food_db.new_products already has documents. Drop it first to re-run:");
    print('  db.getSiblingDB("smart_food_db").new_products.drop()');
    quit(1);
}

// Create indexes on the raw collection to speed up processing
off.products.createIndex({ code: 1 });

function nutriment(product, key) {
    return product.nutriments ? product.nutriments[key] || null : null;
}

let batch = [];
let total = 0;

// Iterate over each document in the raw products collection
off.products.find().forEach(function (product) {

    // Build a normalized product document with default values if fields are missing
    const newProductDoc = {
        // Core Product Information
        product_id: product._id,  // OFF uses the barcode as _id
        product_name: product.product_name || "Unknown",
        brands: product.brands ? product.brands.split(",") : [],
        categories_tags: product.categories_tags || [],
        labels_tags: product.labels_tags || [],
        origins_tags: product.origins_tags || [],
        barcode: product.code || "Unknown",  // OFF uses "code" as the barcode

        // Dietary and Allergen Information
        allergens_tags: product.allergens_tags || [],
        ingredients_tags: product.ingredients_tags || [],
        traces_tags: product.traces_tags || [],
        dietary_restrictions_tags: product.labels_tags || [],
        nova_group: product.nova_group || null,
        nutriscore_grade: product.nutriscore_grade || "Unknown",

        // Nutritional Information
        nutriments: {
            "energy-kcal_100g": nutriment(product, "energy-kcal_100g"),
            "fat_100g": nutriment(product, "fat_100g"),
            "saturated-fat_100g": nutriment(product, "saturated-fat_100g"),
            "carbohydrates_100g": nutriment(product, "carbohydrates_100g"),
            "sugars_100g": nutriment(product, "sugars_100g"),
            "proteins_100g": nutriment(product, "proteins_100g"),
            "fiber_100g": nutriment(product, "fiber_100g"),
            "salt_100g": nutriment(product, "salt_100g"),
            "sodium_100g": nutriment(product, "sodium_100g"),
            "cholesterol_100g": nutriment(product, "cholesterol_100g")
        },
        nutrition_grades: product.nutrition_grades || product.nutriscore_grade || "Unknown",

        // Additional Metadata
        ingredients_text: product.ingredients_text || "Unknown",
        image_url: product.image_url || "",
        serving_size: product.serving_size || "Unknown",
        additives_tags: product.additives_tags || [],
        ecoscore_grade: product.ecoscore_grade || "Unknown",
        packaging_tags: product.packaging_tags || [],
        last_modified_t: product.last_modified_t || null,

        // Fields for AI and Personalization (initially empty)
        user_reviews: [],
        compatibility_score: null,
        alternative_products: [],

        // Fields for Community and Alerts (initially empty)
        user_contributions: [],
        recall_alerts: []
    };

    batch.push(newProductDoc);
    if (batch.length === BATCH_SIZE) {
        target.insertMany(batch, { ordered: false });
        total += batch.length;
        batch = [];
        if (total % 100000 === 0) print(`Migrated ${total} products...`);
    }
});

if (batch.length > 0) {
    target.insertMany(batch, { ordered: false });
    total += batch.length;
}

// Indexes used by search, barcode lookup and dietary filtering
target.createIndex({ product_id: 1 });
target.createIndex({ barcode: 1 });
target.createIndex({ product_name: 1 });
target.createIndex({ dietary_restrictions_tags: 1 });
target.createIndex({ allergens_tags: 1 });

print(`Data migration and normalization completed successfully. ${total} products written.`);
