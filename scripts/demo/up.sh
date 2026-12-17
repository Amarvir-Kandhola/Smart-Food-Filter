#!/usr/bin/env bash
# Start the whole app in podman containers for recording the demo.
# Usage: scripts/demo/up.sh [WORK_DIR]   (WORK_DIR holds generated data; default /tmp/sff-demo)
set -euo pipefail

REPO="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="${1:-/tmp/sff-demo}"
mkdir -p "$WORK/data" "$WORK/node_modules"

# Backend image: Python 3.12 + zbar + the backend requirements (minus the GPU chatbot package)
if ! podman image exists sff-backend; then
  grep -v '^gpt4all' "$REPO/Backend/API/requirements.txt" > "$WORK/requirements.txt"
  cat > "$WORK/Containerfile" <<'CF'
FROM docker.io/library/python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends libzbar0 libgl1 libglib2.0-0 build-essential \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir "numpy<2" && pip install --no-cache-dir -r /tmp/requirements.txt requests
CF
  podman build -t sff-backend "$WORK"
fi

cat > "$WORK/backend.env" <<ENV
POSTGRES_URL=postgresql://postgres:postgres@localhost:5432/smart_food_db
JWT_SECRET_KEY=demo-only-$(head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n')
ACCESS_TOKEN_EXPIRE_MINUTES=600
DATA_DIR=/work/data
SVD_MODEL_PATH=/work/data/svd_model.pkl
CHATBOT_DEVICE=cpu
ENV

running() { [ "$(podman inspect -f "{{.State.Running}}" "$1" 2>/dev/null)" = true ]; }

# Databases are left alone if already running, so re-running this script keeps the seeded data
running sff-postgres || podman run -d --replace --name sff-postgres --network host -e POSTGRES_PASSWORD=postgres docker.io/library/postgres:16
running sff-mongo || podman run -d --replace --name sff-mongo --network host docker.io/library/mongo:7

until podman exec sff-postgres pg_isready -U postgres >/dev/null 2>&1; do sleep 1; done
sleep 2
podman exec -i sff-postgres psql -U postgres -c 'CREATE DATABASE smart_food_db;' 2>/dev/null || true
podman exec -i sff-postgres psql -U postgres -d smart_food_db < "$REPO/Backend/Database/postgres/schema.sql"

podman run -d --replace --name sff-backend --network host --env-file "$WORK/backend.env" \
  -v "$REPO:/repo:z" -v "$WORK:/work:z" -w /repo/Backend/API sff-backend \
  uvicorn main:app --host 127.0.0.1 --port 8000

podman run -d --replace --name sff-frontend --network host \
  -v "$REPO/Frontend:/app:z" -v "$WORK/node_modules:/app/node_modules:z" -w /app docker.io/library/node:20 \
  sh -c 'npm ci --no-audit --no-fund && npm run dev -- --host 127.0.0.1 --port 5173'

echo "Waiting for backend and frontend..."
until curl -sf http://127.0.0.1:8000/api/v1/health/ >/dev/null 2>&1 || curl -sf http://127.0.0.1:8000/docs >/dev/null 2>&1; do sleep 2; done
until curl -sf http://127.0.0.1:5173 >/dev/null; do sleep 2; done
echo "Up: http://localhost:5173 (API http://localhost:8000/docs)"
