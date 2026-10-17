import client from './client';

// Every personalised recommender returns { recommendations: [...product cards], count, requested_count }

export const getPreferenceRecommendations = (userId, count) =>
  client.get('/foods/recommendations', { params: { user_id: userId, top_n: count } }).then((r) => r.data);

export const getContentBasedRecommendations = (userId, count) =>
  client
    .get(`/recommendations/user_recommendations/${userId}`, { params: { num_recommendations: count } })
    .then((r) => r.data);

export const getCollaborativeRecommendations = (userId, count) =>
  client.get(`/recommendations/recommend/${userId}`, { params: { top_n: count } }).then((r) => r.data);

export const getPopularRecommendations = (userId, count) =>
  client
    .get(`/recommendations/popular_recommendations/${userId}`, { params: { num_recommendations: count } })
    .then((r) => r.data);

export const getMLRecommendations = (userId, count) =>
  client
    .get(`/recommendations/ML_recommend/${userId}`, { params: { num_recommendations: count } })
    .then((r) => r.data);

export const getSimilarFoods = (productId, count = 5) =>
  client
    .get(`/recommend/${encodeURIComponent(productId)}`, { params: { num_recommendations: count } })
    .then((r) => r.data);
