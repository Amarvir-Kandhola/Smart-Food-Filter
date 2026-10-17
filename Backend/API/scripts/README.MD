Maintenance scripts, not used by the API itself.

`generate_interactions.py` gives every user random preferences (if they have none) and about 50 synthetic interactions with products that suit those preferences, so the recommenders have data to learn from. Run it from `Backend/API` with `python -m scripts.generate_interactions`.
