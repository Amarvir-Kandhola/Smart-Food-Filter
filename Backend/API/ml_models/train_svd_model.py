import pymongo
import pandas as pd
from surprise import SVD, Dataset, Reader
from surprise.model_selection import train_test_split
from surprise import accuracy
import pickle
import os

# MongoDB Connection
client = pymongo.MongoClient("mongodb://localhost:27017/")
db = client["smart_food_db"]
interactions_collection = db["user_interactions"]

# Path to save the trained model
MODEL_PATH = os.path.join(os.path.dirname(__file__), "svd_model.pkl")


def fetch_interaction_data():
    """
    Fetch user interaction data from MongoDB and convert it into a DataFrame.
    """
    interactions = list(interactions_collection.find({}, {"_id": 0, "user_id": 1, "product_id": 1, "interaction_type": 1}))

    if not interactions:
        raise ValueError("No user interactions found in the database.")

    # Define interaction mapping
    interaction_mapping = {
        "viewed": 1,
        "liked": 3,
        "disliked": -2,
        "added_to_favorites": 5
    }

    # Convert to DataFrame
    df = pd.DataFrame(interactions)
    df["interaction_score"] = df["interaction_type"].map(interaction_mapping)

    # Drop rows where interaction_score is NaN (unknown interaction types)
    df = df.dropna(subset=["interaction_score"])

    return df[["user_id", "product_id", "interaction_score"]]


def train_svd_model():
    """
    Train an SVD model for food recommendations and save it to a file.
    """
    # Fetch interaction data
    interaction_df = fetch_interaction_data()

    # Define rating scale based on the interaction mapping (-2 to 5)
    reader = Reader(rating_scale=(-2, 5))

    # Load dataset into Surprise
    data = Dataset.load_from_df(interaction_df[["user_id", "product_id", "interaction_score"]], reader)

    # Split dataset into training and testing sets
    trainset, testset = train_test_split(data, test_size=0.2)

    # Train SVD model
    model = SVD()
    model.fit(trainset)

    # Evaluate model performance
    predictions = model.test(testset)
    rmse = accuracy.rmse(predictions)
    print(f"Model Trained! RMSE: {rmse}")

    # Save the trained model
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(model, f)
    print(f"Model saved at {MODEL_PATH}")


if __name__ == "__main__":
    train_svd_model()
