import pandas as pd
import pickle
import os
from sklearn.feature_extraction.text import TfidfVectorizer
from scipy.sparse import save_npz

# Load food data from CSV
csv_file = "food_text_data.csv" 
df = pd.read_csv(csv_file)

# Use "text" instead of "ingredients"
df["text"] = df["text"].fillna("")  # Fill missing values with empty strings

# Initialize TF-IDF Vectorizer
vectorizer = TfidfVectorizer(
    max_features=100000,  # Limit vocabulary size to reduce space usage
    stop_words="english",
    ngram_range=(1, 2)  # Include bigrams for better context
)

# Fit & Transform text column into TF-IDF Vectors
tfidf_matrix = vectorizer.fit_transform(df["text"])

# Save the TF-IDF matrix as a compressed sparse format
tfidf_file = "tfidf_vectors.npz"  # Save in the same folder
save_npz(tfidf_file, tfidf_matrix)

# Save the TF-IDF vectorizer separately (needed for inference)
vectorizer_file = "tfidf_vectorizer.pkl"  # Save in the same folder
with open(vectorizer_file, "wb") as f:
    pickle.dump(vectorizer, f)

# Print file sizes
tfidf_size = os.path.getsize(tfidf_file) / (1024 * 1024)  # Convert to MB
vectorizer_size = os.path.getsize(vectorizer_file) / (1024 * 1024)  # Convert to MB

print(f"TF-IDF vectors saved: {tfidf_file} ({tfidf_size:.2f} MB)")
print(f"Vectorizer saved: {vectorizer_file} ({vectorizer_size:.2f} MB)")
