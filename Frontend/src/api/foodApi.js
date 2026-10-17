import client from './client';

export const getFoodById = (foodId) => client.get(`/foods/${encodeURIComponent(foodId)}`).then((r) => r.data);

// params: { name | barcode | ingredients | allergens, limit, skip }
export const searchFoods = (params) => client.get('/foods/search', { params }).then((r) => r.data);

export const browseFoods = (limit = 12, skip = 0) =>
  client.get('/browse/foods/', { params: { limit, skip } }).then((r) => r.data);

export const checkFoodSuitability = (foodId, userId) =>
  client.get(`/foods/${encodeURIComponent(foodId)}/check`, { params: { user_id: userId } }).then((r) => r.data);
