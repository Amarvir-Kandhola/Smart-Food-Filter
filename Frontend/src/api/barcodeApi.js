import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api/v1';

export const scanBarcode = async (imageFile) => {
  try {
    const formData = new FormData();
    formData.append('file', imageFile);

    // Make POST request of the barcode image
    const response = await axios.post(`${API_BASE_URL}/barcode/scan`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      withCredentials: true
    });

    // Log the full response for debugging
    console.log('Scan response:', response.data);
    
    // Ensure consistent response structure
    if (response.data) {
      return {
        product: response.data.product || response.data, // Handle different response structures
        message: response.data.message || 'Barcode scanned successfully'
      };
    }
    
    throw new Error('Unexpected response format');
  } catch (error) {
    console.error('Error details:', error.response?.data);
    const errorMessage = error.response?.data?.detail || 
                        error.response?.data?.message || 
                        (typeof error.response?.data === 'object' ? JSON.stringify(error.response.data) : error.response?.data) ||
                        error.message || 
                        'Failed to scan barcode';
    throw new Error(errorMessage);
  }
};