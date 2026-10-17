import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Container,
  Typography,
  Chip,
  Stack,
  Box,
  Divider,
  Alert,
  CircularProgress,
  Button
} from '@mui/material';
import { getFoodById, checkFoodSuitability } from '../api/foodApi';
import AuthContext from '../context/AuthContext';

const FoodCheckPage = () => {
  // Get food_id from URL parameters
  const { food_id } = useParams();
  // Get authentication context values
  const { user, token, isAuthenticated } = useContext(AuthContext);
  // Navigation hook for redirecting
  const navigate = useNavigate();

  // State management
  const [productData, setProductData] = useState(null); // Stores product details
  const [result, setResult] = useState(null); // Stores compatibility check result
  const [loading, setLoading] = useState(true); // Tracks loading state
  const [error, setError] = useState(null); // Stores error messages

  // Effect hook to run when component mounts or dependencies change
  useEffect(() => {
    // Redirect to login if not authenticated
    if (!isAuthenticated || !user?.id) {
      navigate('/login', { state: { from: `/food/${food_id}/check` } });
      return;
    }

    // Async function to fetch product and check compatibility
    const fetchProductAndCheck = async () => {
      try {
        setLoading(true);
        setError(null);
        setProductData(null);
        setResult(null);

        // First fetch the product details to get the barcode
        const product = await getFoodById(food_id);
        setProductData(product);
        
        // Validate product has a barcode
        if (!product?.product_id) {
          throw new Error("Product barcode not found in product details");
        }

        // Perform compatibility check using the barcode
        const compatibilityData = await checkFoodSuitability(
          product.product_id, 
          user.id,
          token
        );
        
        setResult(compatibilityData);
      } catch (err) {
        console.error("Compatibility check error:", {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message
        });

        // Construct user-friendly error message
        let errorMessage = 'Failed to check compatibility';
        if (err.response?.data?.detail) {
          errorMessage = err.response.data.detail;
        } else if (err.message) {
          errorMessage = err.message;
        } else if (err.response?.status === 404) {
          errorMessage = 'Food item not found in our database';
        }

        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchProductAndCheck();
  }, [food_id, isAuthenticated, navigate, token, user?.id]);

  // Loading state UI
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" mt={4}>
        <CircularProgress />
      </Box>
    );
  }

  // Error state UI
  if (error) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
        <Button 
          variant="contained" 
          onClick={() => navigate(-1)}
        >
          Back to Product
        </Button>
      </Container>
    );
  }

  // No results state UI
  if (!result) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="info" sx={{ mb: 3 }}>
          No compatibility results available
        </Alert>
        <Button 
          variant="contained" 
          onClick={() => navigate(-1)}
        >
          Back to Product
        </Button>
      </Container>
    );
  }

  // Main component UI
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {/* Page title */}
      <Typography variant="h4" gutterBottom>
        Compatibility Results
      </Typography>
      
      {/* Product name */}
      <Typography variant="h5" sx={{ mb: 2 }}>
        {result.product_name || productData?.product_name || 'Unknown Product'}
      </Typography>
      
      {/* Suitability status chip */}
      <Chip 
        label={result.is_suitable ? '✅ Suitable' : '❌ Not Suitable'} 
        color={result.is_suitable ? 'success' : 'error'}
        sx={{ 
          mb: 3, 
          fontSize: '1rem',
          padding: '8px 16px',
          fontWeight: 'bold'
        }}
      />
      
      <Divider sx={{ my: 3 }} />
      
      {/* Display violation details if product is not suitable */}
      {!result.is_suitable && (
        <>
          <Typography variant="h6" gutterBottom>
            Reasons this product may not be suitable:
          </Typography>
          
          {/* Allergen violations section */}
          {result.allergen_violations && result.allergen_violations !== "None detected" && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                Allergens:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {Array.isArray(result.allergen_violations) ? 
                  result.allergen_violations.map(allergen => (
                    <Chip 
                      key={allergen} 
                      label={allergen} 
                      color="error" 
                      sx={{ mb: 1 }} 
                    />
                  )) : (
                    <Typography>{result.allergen_violations}</Typography>
                  )}
              </Stack>
            </Box>
          )}
          
          {/* Dietary restriction violations section */}
          {result.restriction_violations && result.restriction_violations !== "None detected" && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                Dietary Restrictions:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {Array.isArray(result.restriction_violations) ? 
                  result.restriction_violations.map(restriction => (
                    <Chip 
                      key={restriction} 
                      label={restriction} 
                      color="warning" 
                      sx={{ mb: 1 }} 
                    />
                  )) : (
                    <Typography>{result.restriction_violations}</Typography>
                  )}
              </Stack>
            </Box>
          )}
          
          {/* Disliked ingredients violations section */}
          {result.disliked_violations && result.disliked_violations !== "None detected" && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" gutterBottom>
                Disliked Ingredients:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {Array.isArray(result.disliked_violations) ? 
                  result.disliked_violations.map(ingredient => (
                    <Chip 
                      key={ingredient} 
                      label={ingredient} 
                      color="info" 
                      sx={{ mb: 1 }} 
                    />
                  )) : (
                    <Typography>{result.disliked_violations}</Typography>
                  )}
              </Stack>
            </Box>
          )}
        </>
      )}
      
      {/* Back button */}
      <Button 
        variant="contained" 
        onClick={() => navigate(-1)}
        sx={{ mt: 3 }}
      >
        Back to Product
      </Button>
    </Container>
  );
};

export default FoodCheckPage;