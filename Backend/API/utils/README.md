Builds the TF-IDF files used by the similar-foods (`routers/recommend_foods.py`) and content-based (`routers/content_based_recommendation.py`) recommenders.

Run from `Backend/API`:

1. `python -m utils.preprocess_food_data` exports each product's text from MongoDB to `food_text_data.csv`
2. `python -m utils.generate_tfidf_vectors` turns that CSV into `tfidf_vectors.npz` and `tfidf_vectorizer.pkl`

The generated files are too large to commit. `test_images/` holds barcode photos used by the barcode tests.
