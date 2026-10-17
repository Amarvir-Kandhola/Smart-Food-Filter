import axios from "axios";

const API_BASE_URL = "http://localhost:8000/api/v1/interactions";

export const logInteraction = async (userId, productId, productName, interactionType, token) => {
  try {
    // Using URL parameters instead of FormData to match FastAPI's expectation

    // Make POST request to log the interaction
    const response = await axios.post(
      `${API_BASE_URL}/`,
      null,  // No body needed since query params are being used
      {
        params: {
          user_id: userId,
          product_id: productId,
          product_name: productName,
          interaction_type: interactionType
        },
        headers: { 
          Authorization: `Bearer ${token}`
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Interaction error details:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    throw error.response?.data?.detail || error.message || 'Failed to log interaction';
  }
};

export const deleteInteraction = async (interactionId, token) => {
  try {

    // Make DELETE request to delete the interaction
    const response = await axios.delete(
      `${API_BASE_URL}/${interactionId}`,
      {
        headers: { 
          Authorization: `Bearer ${token}`
        }
      }
    );
    return response.data;
  } catch (error) {
    console.error('Delete interaction error:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    throw error.response?.data?.detail || error.message || 'Failed to delete interaction';
  }
};

export const fetchUserInteractions = async (userId, token) => {
  try {
    // Make GET request of the users interactions
    const response = await axios.get(
      `${API_BASE_URL}/${userId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return { success: true, data: response.data };
  } catch (error) {
    console.error("Failed to fetch user interactions:", error);
    return {
      success: false,
      message: error.response?.data?.detail || "Failed to fetch interactions",
    };
  }
};