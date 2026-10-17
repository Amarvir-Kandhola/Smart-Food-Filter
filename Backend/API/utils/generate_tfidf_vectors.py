"""Build TF-IDF vectors from food_text_data.csv (made by utils/preprocess_food_data.py).

Run from Backend/API:  python -m utils.generate_tfidf_vectors
Writes tfidf_vectors.npz (used by the recommenders) and tfidf_vectorizer.pkl.
"""
import logging
import pickle

import numpy as np
import pandas as pd
from scipy.sparse import save_npz
from sklearn.feature_extraction.text import TfidfVectorizer

from config import settings
from services.tfidf import MATRIX_FILE, TEXT_FILE

logger = logging.getLogger(__name__)

VECTORIZER_FILE = "tfidf_vectorizer.pkl"


def build_vectors(texts: pd.Series):
    vectorizer = TfidfVectorizer(
        max_features=100_000,  # caps the vocabulary to keep the matrix a manageable size
        stop_words="english",
        ngram_range=(1, 2),  # bigrams capture phrases such as "peanut butter"
        dtype=np.float32,  # half the memory of the default float64
    )
    return vectorizer, vectorizer.fit_transform(texts)


def main() -> None:
    data_dir = settings.data_dir
    foods = pd.read_csv(data_dir / TEXT_FILE, usecols=["text"], dtype=str, keep_default_na=False)
    logger.info("Vectorising %d products...", len(foods))
    vectorizer, matrix = build_vectors(foods["text"])

    save_npz(data_dir / MATRIX_FILE, matrix)
    with open(data_dir / VECTORIZER_FILE, "wb") as file:
        pickle.dump(vectorizer, file)

    for name in (MATRIX_FILE, VECTORIZER_FILE):
        logger.info("Saved %s (%.1f MB)", name, (data_dir / name).stat().st_size / 1024 / 1024)


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    main()
