# Smart Food Filter – Personalized Dietary System

A web app that checks food products against a user's dietary preferences, allergens and disliked ingredients. It includes search, barcode scanning, several recommenders (TF-IDF content-based, collaborative filtering, popularity, SVD) and a local AI chatbot.

- **Backend:** FastAPI ([Backend/API](Backend/API)). PostgreSQL stores user accounts; MongoDB stores products, preferences and interactions.
- **Frontend:** React + Vite + Material UI ([Frontend](Frontend))

Built as a BSc Computer Science dissertation project at Cardiff University (2025).

## What is not in this repo

The databases, secrets and large generated files are not committed. Each setup step below creates one of them:

| Step | What it creates | Size |
|---|---|---|
| [1. PostgreSQL](#1-postgresql) | `smart_food_db` database for user accounts | — |
| [2. MongoDB product data](#2-mongodb-product-data) | Product data in MongoDB | ~1.3 GB |
| [3. Backend](#3-backend) | `.env` file (database password, JWT key) | — |
| [4. Chatbot model](#4-chatbot-model) | `qwen2-1_5b-instruct-q4_0.gguf` | ~1 GB |
| [5. Recommender files](#5-generate-the-recommender-files) | TF-IDF files (`food_text_data.csv`, `tfidf_vectors.npz`, `tfidf_vectorizer.pkl`) and `svd_model.pkl` | ~2.4 GB |

## Setup

Prerequisites: Python 3.10+, Node.js 18+, PostgreSQL, MongoDB with [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools) (`mongorestore`, `mongosh`), and the `zbar` library for barcode scanning (`sudo apt install libzbar0` on Ubuntu).

Commands are for Linux/macOS. On Windows, activate the virtual environment with `venv\Scripts\activate` instead.

### 1. PostgreSQL

```bash
psql -U postgres -f Backend/Database/postgres/create_database.sql
psql -U postgres -d smart_food_db -f Backend/Database/postgres/schema.sql
```

### 2. MongoDB product data

The product data comes from the [Open Food Facts](https://world.openfoodfacts.org/data) MongoDB dump (about 10 GB compressed, 60 GB uncompressed). Restoring it creates a raw `off` database. The migration script then copies the fields the app uses into `smart_food_db.new_products` and creates the indexes.

```bash
mongod   # if MongoDB isn't already running as a service

wget https://static.openfoodfacts.org/data/openfoodfacts-mongodbdump.gz
mongorestore --gzip --archive=openfoodfacts-mongodbdump.gz
mongosh Backend/Database/mongo/migrate_off.js
```

The migration takes a long time. Once it finishes you can drop the raw database (`mongosh --eval 'db.getSiblingDB("off").dropDatabase()'`) to free about 25 GB.

The dump is updated continuously, so you'll get more products than the 3.6 million used in the report.

Open Food Facts data is available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/).

### 3. Backend

```bash
cd Backend/API
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env   # then edit .env: set your Postgres password and a JWT key
```

### 4. Chatbot model

The backend won't start without the chatbot model file. Download `qwen2-1_5b-instruct-q4_0.gguf` (listed as *Qwen2-1.5B-Instruct* in the GPT4All model list) and put it in [Backend/API/chatbot_model/](Backend/API/chatbot_model/). It uses the GPU by default (`device="gpu"` in [routers/chatbot.py](Backend/API/routers/chatbot.py)).

### 5. Generate the recommender files

TF-IDF content-based recommendations (these files are loaded when the backend starts):

```bash
cd Backend/API/utils
python preprocess_food_data.py      # -> food_text_data.csv
python generate_tfidf_vectors.py    # -> tfidf_vectors.npz, tfidf_vectorizer.pkl
cd ..
```

The SVD model needs user interactions. Register some users in the app, or run the generator for existing users, then train:

```bash
python scripts/generate_interactions.py   # synthetic interactions for users in MongoDB
python ml_models/train_svd_model.py       # -> ml_models/svd_model.pkl
```

You can also retrain later from the app's System Config page (`POST /api/v1/recommendations/train-svd-model`).

### 6. Run

```bash
# Backend (from Backend/API, venv active)
uvicorn main:app --reload
```

Wait for the backend to finish loading; it caches the whole product collection at startup. API docs are at http://127.0.0.1:8000/docs.

```bash
# Frontend
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173.
