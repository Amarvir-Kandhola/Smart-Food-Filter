import { useState, useEffect, useContext } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { 
  Container,
  Typography,
  Chip,
  Stack,
  Box,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableRow,
  CircularProgress,
  Alert,
  IconButton,
  Snackbar,
  Paper
} from '@mui/material';
import { Favorite, FavoriteBorder, ThumbUp, ThumbDown, ArrowBack } from '@mui/icons-material';
import axios from 'axios';
import { logInteraction } from '../api/interactionsApi';
import AuthContext from '../context/AuthContext'; 

// API endpoint constants
const API_BASE_URL = "http://localhost:8000/api/v1/foods";
const BROWSE_BASE_URL = "http://localhost:8000/api/v1/browse";



const ProductDetail = () => {
  // Get product ID from URL parameters
  const { id } = useParams();
  const navigate = useNavigate();

  // State management
  const [product, setProduct] = useState(null); // Stores product details
  const [loading, setLoading] = useState(true); // Tracks loading state
  const [error, setError] = useState(null); // Stores error messages
  const [interactionState, setInteractionState] = useState({
    liked: false, // Tracks like status
    disliked: false, // Tracks dislike status
    favorite: false // Tracks favorite status
  });
  const [snackbar, setSnackbar] = useState({ 
    open: false,  // Controls snackbar visibility
    message: '', // Snackbar message content
    severity: 'success' // Snackbar alert type
  });
  
  // Get authentication context values
  const { user, token, isAuthenticated } = useContext(AuthContext);

  // Effect hook to fetch product details on component mount
  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        // Fetch product details from API
        const response = await axios.get(`${API_BASE_URL}/${id}`);
        setProduct(response.data);
        
        // Log 'viewed' interaction when product is loaded if user is logged in
        if (isAuthenticated && user && token) {
          try {
            await logInteraction(
              parseInt(user.id, 10),
              id, // product_id from URL params
              response.data.name || 'Unknown Product',
              'viewed',
              token
            );
            console.log('Viewed interaction logged successfully');
          } catch (interactionError) {
            console.error('Failed to log view interaction:', interactionError);
          }
        }
      } catch (err) {
        // Handle different error formats
        const errorMessage = err.response?.data?.detail || err.message || 'Failed to fetch product details';
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id, user, token, isAuthenticated]);

  // Handler for user interactions (like/dislike/favorite)
  const handleInteraction = async (type) => {
    // Check authentication status
    if (!isAuthenticated || !user || !token) {
      setSnackbar({
        open: true,
        message: 'Please log in to interact with products',
        severity: 'warning'
      });
      return;
    }

    try {
      console.log('Attempting to log interaction:', {
        userId: user.id,
        productId: id,
        productName: product.name || 'Unknown Product',
        interactionType: type
      });

      // Log interaction to API
      await logInteraction(
        parseInt(user.id, 10),
        id,
        product.name || 'Unknown Product',
        type,
        token
      );

      // Update interaction state
      setInteractionState(prev => ({
        ...prev,
        ...(type === 'liked' && { liked: !prev.liked, disliked: false }),
        ...(type === 'disliked' && { disliked: !prev.disliked, liked: false }),
        ...(type === 'added_to_favorites' && { favorite: !prev.favorite })
      }));

      // Show success message
      setSnackbar({
        open: true,
        message: getInteractionMessage(type, interactionState),
        severity: 'success'
      });
      
    } catch (error) {
      console.error('Interaction failed:', {
        error: error.response?.data || error.message,
        status: error.response?.status
      });

      // Show error message
      setSnackbar({
        open: true,
        message: error.response?.data?.detail || error.message || 'Failed to log interaction',
        severity: 'error'
      });
    }
  };

  // Helper function to generate interaction messages
  const getInteractionMessage = (type, currentState) => {
    switch(type) {
      case 'viewed':
        return 'Product viewed';
      case 'liked':
        return currentState.liked ? 'Removed like' : 'Product liked';
      case 'disliked':
        return currentState.disliked ? 'Removed dislike' : 'Product disliked';
      case 'added_to_favorites':
        return currentState.favorite ? 'Removed from favorites' : 'Added to favorites';
      default:
        return 'Action completed';
    }
  };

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
    return <Alert severity="error">{error}</Alert>;
  }

  // No product found state
  if (!product) {
    return <Alert severity="info">Product not found</Alert>;
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      {/* Main product card with light green background */}
      <Paper elevation={3} sx={{ p: 3, borderRadius: 3, backgroundColor: '#ddffcc' }}>
        {/* Product header with name and interaction buttons */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <IconButton 
            onClick={() => navigate(-1)}
            sx={{ mr: 1 }}
          >
            <ArrowBack />
          </IconButton>
          <Typography variant="h4" fontWeight="bold" color="primary.dark">
            {product.name || 'Unknown Product'}
          </Typography>

          {/* Interaction buttons (visible only when authenticated) */}
          {isAuthenticated && user && token && (
            <Stack direction="row" spacing={1}>
              <IconButton
                color={interactionState.liked ? 'primary' : 'default'}
                onClick={() => handleInteraction('liked')}
              >
                <ThumbUp />
              </IconButton>
              <IconButton
                color={interactionState.disliked ? 'error' : 'default'}
                onClick={() => handleInteraction('disliked')}
              >
                <ThumbDown />
              </IconButton>
              <IconButton
                color={interactionState.favorite ? 'secondary' : 'default'}
                onClick={() => handleInteraction('added_to_favorites')}
              >
                {interactionState.favorite ? <Favorite /> : <FavoriteBorder />}
              </IconButton>
            </Stack>
          )}
        </Box>
        
        {/* Product brand */}
        <Typography variant="subtitle1" color="text.secondary" gutterBottom>
          {product.brands || 'Unknown brand'}
        </Typography>
        
        {/* Nutrition score chips */}
        <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap">
          {product.nutriscore && (
            <Chip
              label={`Nutri-Score: ${product.nutriscore.toUpperCase()}`}
              color="primary"
              variant="outlined"
            />
          )}
          {product.nova_group && (
            <Chip
              label={`NOVA Group: ${product.nova_group}`}
              color="secondary"
              variant="outlined"
            />
          )}
        </Stack>

        <Divider sx={{ my: 3 }} />
        
        {/* Ingredients section */}
        <Typography variant="h6" color="primary" gutterBottom>
          Ingredients
        </Typography>
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1">{product.ingredients || 'No ingredients listed.'}</Typography>
        </Box>

        {/* Categories section */}
        {product.categories?.length > 0 && (
          <>
            <Typography variant="h6" gutterBottom color="primary">Categories</Typography>
            <Stack direction="row" spacing={1} sx={{ mb: 3 }} flexWrap="wrap">
              {product.categories.map((category) => (
                <Chip
                  key={category}
                  label={category.replace('en:', '')}
                  variant="outlined"
                  sx={{ mb: 1 }}
                />
              ))}
            </Stack>
          </>
        )}

        {/* Allergens section */}
        {product.allergens?.length > 0 && (
          <>
            <Typography variant="h6" gutterBottom color="error">Allergens</Typography>
            <Stack direction="row" spacing={1} sx={{ mb: 3 }} flexWrap="wrap">
              {product.allergens.map((allergen) => (
                <Chip
                  key={allergen}
                  label={allergen.replace('en:', '')}
                  color="error"
                  variant="outlined"
                  sx={{ mb: 1 }}
                />
              ))}
            </Stack>
          </>
        )}

        {/* Nutritional information table */}
        {product.nutritional_info && Object.keys(product.nutritional_info).length > 0 && (
          <>
            <Typography variant="h6" gutterBottom color="primary">
              Nutritional Information (per 100g)
            </Typography>
            <Paper elevation={1} sx={{ p: 2, mt: 2 }}>
              <Table>
                <TableBody>
                  {Object.entries(product.nutritional_info).map(([key, value]) => (
                    <TableRow key={key}>
                      <TableCell sx={{ fontWeight: 'bold' }}>
                        {key.replace(/_/g, ' ')}
                      </TableCell>
                      <TableCell>
                        {typeof value === 'number' ? value.toFixed(2) : value}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </>
        )}
      </Paper>

      {/* Snackbar for showing interaction feedback */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={snackbar.severity}
          sx={{ width: '100%' }}
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ProductDetail;