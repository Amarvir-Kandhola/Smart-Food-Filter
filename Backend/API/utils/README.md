First run preprocess_food_data.py to generate the CSV file
Then run generate_tfidf_vectors.py, it needs the generated CSV file to work
When done successfully generate_tfidf_vectors.py will generate a pkl file and a npz file
These files are then used in recommend_foods.py and content_based_recommendation.py in their respective endpoints to recommend similar foods

Note, my CSV, pkl and npz files are not included in the submission as they take up too much space
Follow the instructions above to generate them