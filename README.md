# Smart Food Filter – Personalized Dietary System

A web app that checks food products against a user's dietary preferences, allergens and disliked ingredients. It includes search, barcode scanning, several recommenders (TF-IDF content-based, collaborative filtering, popularity, SVD) and a local AI chatbot.

- **Backend:** FastAPI ([Backend/API](Backend/API)). PostgreSQL stores user accounts; MongoDB stores products, preferences and interactions.
- **Frontend:** React + Vite + Material UI ([Frontend](Frontend))

Built as a BSc Computer Science dissertation project at Cardiff University (2025).

## Demo video

[![Smart Food Filter demo video: click to play](docs/demo/poster.jpg)](docs/demo/smart-food-filter-demo.mp4)

A 2¾-minute captioned walkthrough (MP4, no audio). It covers:

- browsing and searching products
- the suitability check, including trace warnings and unsuitable foods
- barcode scanning
- similar foods
- all five recommenders
- the phone layout

It was recorded with a sample of about 1,350 Open Food Facts products. [scripts/demo](scripts/demo) has the scripts to re-record it.

## Screenshots

| Home | Browse |
|---|---|
| ![Home page](docs/screenshots/home.png) | ![Browsing products](docs/screenshots/browse.png) |

| Suitability check | Recommendations |
|---|---|
| ![Product page with a suitability check and a trace warning](docs/screenshots/product-check.png) | ![Content-based recommendations](docs/screenshots/recommendations.png) |

| Chatbot | Mobile menu |
|---|---|
| ![SmartFoodBot answering a question](docs/screenshots/chatbot.png) | ![Navigation menu on a phone](docs/screenshots/mobile-menu.png) |

## What is not in this repo

The databases, secrets and large generated files are not committed. Each setup step below creates one of them:

| Step | What it creates | Size |
|---|---|---|
| [1. PostgreSQL](#1-postgresql) | `smart_food_db` database for user accounts | — |
| [2. MongoDB product data](#2-mongodb-product-data) | Product data in MongoDB | ~1.3 GB |
| [3. Backend](#3-backend) | `.env` file (database password, JWT key) | — |
| [4. Chatbot model](#4-chatbot-model) (optional) | `qwen2-1_5b-instruct-q4_0.gguf` | ~1 GB |
| [5. Recommender files](#5-generate-the-recommender-files) | TF-IDF files (`food_text_data.csv`, `tfidf_vectors.npz`, `tfidf_vectorizer.pkl`) and `svd_model.pkl` | ~2.4 GB |

The backend starts without the chatbot model and recommender files. The features that need them return a message saying what's missing, and the System page shows what is set up.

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

`.env.example` also lists optional settings, such as the MongoDB URL and where the model files live.

### 4. Chatbot model

Download `qwen2-1_5b-instruct-q4_0.gguf` (listed as *Qwen2-1.5B-Instruct* in the GPT4All model list) and put it in [Backend/API/chatbot_model/](Backend/API/chatbot_model/). It loads the first time someone uses the chatbot. It runs on the GPU when it can and falls back to the CPU; set `CHATBOT_DEVICE=cpu` in `.env` to always use the CPU.

### 5. Generate the recommender files

Run these from `Backend/API` with the virtual environment active.

TF-IDF vectors, used by the similar-foods and content-based recommenders:

```bash
python -m utils.preprocess_food_data     # -> utils/food_text_data.csv
python -m utils.generate_tfidf_vectors   # -> utils/tfidf_vectors.npz, utils/tfidf_vectorizer.pkl
```

The SVD model needs user interactions. Register some users in the app, or generate synthetic interactions for the existing users, then train:

```bash
python -m scripts.generate_interactions   # interactions that respect each user's preferences
python -m ml_models.train_svd_model       # -> ml_models/svd_model.pkl
```

You can also retrain later from the app's System page.

### 6. Run

```bash
# Backend (from Backend/API, venv active)
uvicorn main:app --reload
```

API docs are at http://127.0.0.1:8000/docs. To call protected endpoints there, log in with `POST /api/v1/auth/login/`, click **Authorize** and paste the `access_token`.

```bash
# Frontend
cd Frontend
npm install
npm run dev
```

Open http://localhost:5173. If the backend isn't on `localhost:8000`, set `VITE_API_URL` (see `Frontend/.env.example`).

## Tests

The tests don't need PostgreSQL, MongoDB or any of the generated files. They use an in-memory SQLite database, `mongomock` and small fixture data.

```bash
# Backend (from Backend/API, venv active)
pip install -r requirements-dev.txt
pytest

# Frontend (from Frontend)
npm test
npm run lint
```
