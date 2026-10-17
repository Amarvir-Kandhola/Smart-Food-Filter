import axios from 'axios';

const API_BASE_URL = "http://localhost:8000/api/v1";
const FOODS_API_BASE_URL = "http://localhost:8000/api/v1/foods";

export const getBasicRecommendations = async (userId, token, numRecommendations = 10) => {
  try {
    // Make GET request of the preference based recommendations
    const response = await axios.get(`${FOODS_API_BASE_URL}/recommendations`, {
      params: { 
        user_id: userId,
        top_n: numRecommendations
      },
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.detail || error.message || 'Failed to fetch recommendations';
  }
};

export const getTfidfRecommendations = async (productId, numRecommendations = 5) => {
  try {
    // Make GET request of the Tfid recommendations
    const response = await axios.get(`${API_BASE_URL}/recommend/${productId}`, {
      params: { num_recommendations: numRecommendations }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.detail || error.message || 'Failed to fetch recommendations';
  }
};


export const getContentBasedRecommendations = async (userId, numRecommendations) => {
  try {
    // Make GET request of the content based recommendations
    const response = await axios.get(`${API_BASE_URL}/recommendations/user_recommendations/${userId}`, {
      params: { 
        num_recommendations: numRecommendations 
      }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.detail || error.message || 'Failed to fetch personalized recommendations';
  }
};


  export const getCollaborativeRecommendations = async (userId, numRecommendations) => {
    try {
      // Make GET request of collaborative reccomendations
      const response = await axios.get(`${API_BASE_URL}/recommendations/recommend/${userId}`, {
        params: { 
          top_n: numRecommendations  // Changed from num_recommendations to top_n
        }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data?.detail || error.message || 'Failed to fetch collaborative recommendations';
    }
};

  
export const getPopularRecommendations = async (userId, numRecommendations) => {
  try {
    // Make GET request of popular recommendations
    const response = await axios.get(`${API_BASE_URL}/recommendations/popular_recommendations/${userId}`, {
      params: { 
        num_recommendations: numRecommendations 
      }
    });
    return response.data;
  } catch (error) {
    throw error.response?.data?.detail || error.message || 'Failed to fetch popular recommendations';
  }
};


export const getMLrecommendations = async (userId, numRecommendations) => {
  try {
    // Make GET request of the Machine Learning recommendations
    const response = await axios.get(`${API_BASE_URL}/recommendations/ML_recommend/${userId}`, {
      params: { 
        num_recommendations: numRecommendations
      }
    });
    // Ensure the response has the expected structure
    if (response.data && Array.isArray(response.data.recommendations)) {
      return response.data;
    }
    throw new Error('Invalid response format from ML recommendations');
  } catch (error) {
    throw error.response?.data?.detail || error.message || 'Failed to fetch ML recommendations';
  }
};