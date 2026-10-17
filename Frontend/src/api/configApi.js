import axios from 'axios';

const API_BASE_URL = "http://localhost:8000/api/v1";

export const refreshCache = async () => {
  try {
    // Make a POST request for refreshing the cache
    const response = await axios.post(`${API_BASE_URL}/recommendations/refresh-cache/`);
    return response.data.message || 'Cache refreshed successfully';
  } catch (error) {
    const errorDetail = error.response?.data?.detail;
    if (typeof errorDetail === 'object') {
      throw JSON.stringify(errorDetail, null, 2);
    }
    throw error.response?.data?.detail || 
          error.message || 
          'Failed to refresh the cache';
  }
};

export const trainSVDmodel = async () => {
  try {
    // Make a POST request for retraining the SVD model
    const response = await axios.post(`${API_BASE_URL}/recommendations/train-svd-model`);
    return response.data.message || 'Model trained successfully';
  } catch (error) {
    const errorDetail = error.response?.data?.detail;
    if (typeof errorDetail === 'object') {
      throw JSON.stringify(errorDetail, null, 2);
    }
    throw error.response?.data?.detail || 
          error.message || 
          'Failed to train SVD model';
  }
};

export const healthCheck = async () => {
  try {
    // Make a GET request for the health check
    const response = await axios.get(`${API_BASE_URL}/health`);
    return response.data.message || 'Health check successful';
  } catch (error) {
    // Handle nested error structure
    const errorDetail = error.response?.data?.detail;
    if (typeof errorDetail === 'object') {
      throw JSON.stringify(errorDetail, null, 2);  // Convert object to formatted string
    }
    throw error.response?.data?.detail?.message || 
          error.message || 
          'Failed to perform health check';
  }
};