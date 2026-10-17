import axios from 'axios';

const API_BASE_URL = "http://localhost:8000/api/v1/foods";
const BROWSE_BASE_URL = "http://localhost:8000/api/v1/browse";

export const getFoodById = async (foodId) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/${foodId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching food by ID:', error);
    throw error;
  }
};

export const searchFoods = async (params = {}) => {
    try {
      // Make GET request to search endpoint with optional parameters
      const response = await axios.get(`${API_BASE_URL}/search`, {
        params: {
          name: params.name || undefined, 
          barcode: params.barcode || undefined,
          ingredients: params.ingredients || undefined, 
          allergens: params.allergens || undefined 
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error searching foods:', error);
      throw error;
    }
  };

export const checkFoodSuitability = async (foodId, userId, token) => {
  try {
    // Make authenticated GET request to check endpoint
    const response = await axios.get(`${API_BASE_URL}/${foodId}/check`, {
      params: { user_id: userId },
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  } catch (error) {
    console.error('Error checking food suitability:', error);
    throw error;
  }
};

export const browseFoods = async (limit = 12, skip = 0) => {
  try {
    // Make GET request to browse endpoint with pagination params
    const response = await axios.get(`${BROWSE_BASE_URL}/foods`, {
      params: { 
        limit: Number(limit),
        skip: Number(skip)
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error browsing foods:', error);
    throw error.response?.data?.detail || error.message || 'Failed to fetch foods';
  }
};

