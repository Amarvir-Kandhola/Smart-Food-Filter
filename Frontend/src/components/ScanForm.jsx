import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardContent,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Avatar
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import { scanBarcode } from '../api/barcodeApi';

const ScanForm = () => {
  // State management
  const [selectedFile, setSelectedFile] = useState(null); // Stores the uploaded file
  const [isLoading, setIsLoading] = useState(false); // Tracks API request loading state
  const [error, setError] = useState(null); // Stores error messages
  const [successMessage, setSuccessMessage] = useState(null); // Stores success messages
  const navigate = useNavigate(); // Navigation hook

  // Handles file selection with validation
  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      if (!file.type.match('image.*')) {
        setError('Please select an image file (JPEG, PNG)');
        return;
      }
      setSelectedFile(file);
      setError(null);
      setSuccessMessage(null);
    }
  };

  // Handles form submission and barcode scanning
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!selectedFile) {
      setError('Please select an image file');
      return;
    }

    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await scanBarcode(selectedFile);
      
      // // Extract product ID from various possible response formats
      const productId = response.product_details?.product_id || 
                       response.barcode ||
                       response.product?.product_details?.product_id ||
                       response.product?.barcode;

      if (productId) {
        // Show success message for 2.5 seconds before redirecting
        setSuccessMessage('Barcode scanned successfully! Redirecting...');
        setTimeout(() => {
          navigate(`/food/${productId}`);
        }, 2500);
      } else {
        setError(response.message || 'Product scanned but no product ID found');
      }
    } catch (err) {
      setError(err.message || 'Failed to scan barcode. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardContent>
        {/* Form title */}
        <Typography variant="h5" component="div" gutterBottom>
          Scan Barcode
        </Typography>
        
        {/* Main form container */}
        <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
          {/* File upload button with hidden input */}
          <Button
            component="label"
            variant="outlined"
            startIcon={<CloudUploadIcon />}
            fullWidth
            sx={{ mb: 2 }}
          >
            Upload Barcode Image
            <input
              type="file"
              hidden
              accept="image/jpeg, image/png"
              onChange={handleFileChange}
              disabled={isLoading}
            />
          </Button>

          {/* Selected image preview */}
          {selectedFile && (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 2 }}>
              <Avatar
                src={URL.createObjectURL(selectedFile)}
                variant="rounded"
                sx={{ width: 200, height: 200, mb: 2 }}
              />
              <Typography variant="body2">{selectedFile.name}</Typography>
            </Box>
          )}

          {/* Error message display */}
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error.toString()}
            </Alert>
          )}

          {/* Success message display */}
          {successMessage && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {successMessage}
            </Alert>
          )}

          {/* Submit button with loading state */}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={!selectedFile || isLoading}
          >
            {isLoading ? (
              <>
                <CircularProgress size={24} sx={{ mr: 1 }} />
                Scanning...
              </>
            ) : (
              'Scan Now'
            )}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
};

export default ScanForm;