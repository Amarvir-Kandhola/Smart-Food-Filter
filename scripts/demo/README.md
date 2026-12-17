# Demo video

These scripts recorded [docs/demo/smart-food-filter-demo.mp4](../../docs/demo/smart-food-filter-demo.mp4). They run the whole app in podman containers with a small real sample of Open Food Facts products, so you don't need the 60 GB dump or anything installed locally apart from podman and ffmpeg. The chatbot is left out, because it needs the 1 GB model.

Run them from the repo root. `WORK` holds the generated data, recordings and `node_modules`.

```bash
WORK=/tmp/sff-demo

# 1. Start PostgreSQL, MongoDB, the backend (Python 3.12) and the Vite dev server
scripts/demo/up.sh $WORK

# 2. Seed data: ~1,350 UK products from the OFF API, TF-IDF files, 31 users with interactions, SVD model
podman exec sff-backend python /repo/scripts/demo/seed_off_sample.py
podman exec sff-backend sh -c 'python -m utils.preprocess_food_data && python -m utils.generate_tfidf_vectors'
podman exec sff-backend python /repo/scripts/demo/seed_users.py

# 3. Pre-download product images (Open Food Facts can take ~10 s per image, which shows on camera)
podman exec sff-backend python /repo/scripts/demo/warm_image_cache.py

# 4. Record with Playwright (Chromium) -> $WORK/video/desktop.webm and mobile.webm
mkdir -p $WORK/rec
printf 'FROM mcr.microsoft.com/playwright/python:v1.49.0-noble\nRUN pip install --break-system-packages playwright==1.49.0\n' > $WORK/rec/Containerfile
podman build -t sff-recorder $WORK/rec
podman run --rm --network host --ipc host -v "$PWD:/repo:ro,z" -v "$WORK:/work:z" \
  sff-recorder python /repo/scripts/demo/record_demo.py

# 5. Add the title and end cards and the phone segment, then encode to MP4
scripts/demo/make_video.sh $WORK/video docs/demo/smart-food-filter-demo.mp4

# 6. Stop everything (this also deletes the seeded databases)
scripts/demo/down.sh
```

Notes:

- Use `:z` (lowercase) on volume mounts. `:Z` relabels the repo for one container only, which locks the other containers out of it.
- The OFF API often returns 503 under load. The seed script retries, but a category can still come back empty. Re-running the script is safe because it rebuilds the collection.
- `record_demo.py` serves product images from `$WORK/image-cache` and fills the cache on a miss. A fast run first also warms it.
- Set `DEMO_SPEED=0.2` to make `record_demo.py` run five times faster, as a quick check that every selector still matches.
- The demo user is `alex` / `demo-password`: vegetarian, allergic to peanuts, dislikes mushrooms.
