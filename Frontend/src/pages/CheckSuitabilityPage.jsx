import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Container,
  Typography,
  Grid,
  CircularProgress,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  List,
  ListItem,
  ListItemText,
  Stack
} from '@mui/material';
import SearchBar from '../components/SearchBar';
import { searchFoods, checkFoodSuitability } from '../api/foodApi';
import AuthContext from '../context/AuthContext';

const CheckSuitabilityPage = () => {
  // State for storing search results
  const [results, setResults] = useState([]);
  // State for currently selected food item
  const [selectedFood, setSelectedFood] = useState(null);
  // State to track loading status
  const [loading, setLoading] = useState(false);
  // State to store error messages
  const [error, setError] = useState(null);
  // State to store suitability check result
  const [result, setResult] = useState(null);
  // Get user authentication context
  const { user, token } = useContext(AuthContext);
  // Navigation hook for redirecting
  const navigate = useNavigate();

  // Handler for food search
  const handleSearch = async (params) => {
    try {
      setLoading(true);
      setError(null);
      setSelectedFood(null);
      setResult(null);
      // Call API to search for foods
      const data = await searchFoods(params);
      // Update results state with search response
      setResults(data.products || []);
    } catch (err) {
      // Handle search errors
      setError(err.message || 'Failed to search foods');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Handler for checking food suitability against user preferences
  const handleCheckSuitability = async () => {
    if (!selectedFood || !user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      // Validate product ID exists
      if (!selectedFood.product_id) {
        throw new Error("Product barcode not available");
      }
      
      // Call API to check food suitability
      const response = await checkFoodSuitability(
        selectedFood.product_id,
        user.id,
        token
      );
      // Store the check result
      setResult(response);
    } catch (err) {
      // Handle API errors, prioritizing server-provided error messages
      setError(err.response?.data?.detail || err.message || 'Failed to check food suitability');
    } finally {
      setLoading(false);
    }
  };

  // Render login prompt if user is not authenticated
  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Alert severity="warning" sx={{ mb: 3 }}>
          You need to be logged in to check food suitability.
        </Alert>
        <Button 
          variant="contained" 
          onClick={() => navigate('/login')}
        >
          Go to Login
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Page title */}
      <Typography variant="h3" gutterBottom>
        Check Food Suitability
      </Typography>

      {/* Page description */}
      <Typography variant="body1" paragraph sx={{ mb: 3 }}>
        Search for a food item to check if it matches your dietary preferences.
      </Typography>

      {/* Search bar component */}
      <SearchBar onSearch={handleSearch} />

      {/* Section for checking suitability of selected food */}
      {selectedFood && (
            <Box sx={{ mt: 4, textAlign: 'center' }}>
              {/* Button to trigger suitability check */}
              <Button
                variant="contained"
                color="primary"
                onClick={handleCheckSuitability}
                disabled={loading}
                sx={{ mb: 3 }}
              >
                Check Compatibility with My Preferences
              </Button>

              {/* Display suitability result */}
              {result && (
                <Box>
                  {/* Main suitability status (suitable/not suitable) */}
                  <Alert
                    severity={result.is_suitable ? 'success' : 'error'}
                    sx={{
                      mt: 2,
                      fontWeight: 'bold',
                      display: 'inline-block',
                      px: 3,
                      py: 2,
                      fontSize: '1.1rem',
                    }}
                  >
                    {result.is_suitable ? '✅ Suitable' : '❌ Not Suitable'}
                  </Alert>
                    
                  {/* Detailed violation information if food is not suitable */}
                  {!result.is_suitable && (
                    <Box sx={{ mt: 4 }}>
                      {/* Group violations by type */}
                      {[
                        { label: "Allergen Concerns", key: "allergen_violations" },
                        { label: "Dietary Restriction Issues", key: "restriction_violations" },
                        { label: "Contains Disliked Ingredients", key: "disliked_violations" },
                      ].map((section, index) => {
                        const data = result[section.key];
                        // Skip sections with no violations
                        if (!data || data === "None detected") return null;
  
                        return (
                          <Box key={index} sx={{ mb: 4, textAlign: 'left' }}>
                            <Typography variant="h6" gutterBottom sx={{ color: '#ff0000', fontWeight: 'bold' }}>
                              {section.label}:
                            </Typography>
                            {/* List of violations for this category */}
                            <List dense>
                              {(Array.isArray(data) ? data : [data]).map((item, idx) => (
                                <ListItem key={idx} sx={{ pl: 2 }}>
                                  <ListItemText primary={`• ${item}`} />
                                </ListItem>
                              ))}
                            </List>
                          </Box>
                        );
                      })}
                    </Box>
                  )}
                </Box>
              )}
            </Box>
          )}

      {/* Conditional rendering based on state */}
      {loading ? (
        // Show loading spinner during API calls
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        // Show error message if any
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      ) : results.length > 0 ? (
        // Show search results if available
        <>
          {/* Grid layout for search results */}
          <Grid container spacing={3} sx={{ mt: 2 }}>
            {results.map((food) => (
              <Grid item key={food._id || food.product_id} xs={12} sm={6} md={4}>
                {/* Card component for each food item */}
                <Card
                  onClick={() => setSelectedFood(food)}
                  elevation={selectedFood?._id === food._id ? 6 : 1}
                  sx={{
                    cursor: 'pointer',
                    borderRadius: 3,
                    p: 2,
                    // Highlight selected card
                    backgroundColor: selectedFood?._id === food._id ? '#e0f7fa' : '#fff',
                    transition: '0.3s',
                    border: '2px solid',
                    borderColor: selectedFood?._id === food._id ? 'primary.main' : 'transparent',
                    '&:hover': {
                      boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
                      transform: 'scale(1.02)',
                    },
                  }}
                >
                  <CardContent>
                    {/* Food name */}
                    <Typography variant="h6" gutterBottom>
                      {food.product_name || 'Unknown Product'}
                    </Typography>

                    {/* Brand information if available */}
                    {food.brands && (
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {food.brands}
                      </Typography>
                    )}

                    {/* Nutrition indicators */}
                    <Stack direction="row" spacing={1} flexWrap="wrap" mt={1}>
                      {food.nutriscore_grade && (
                        <Chip
                          label={`Nutri-Score: ${food.nutriscore_grade.toUpperCase()}`}
                          color="primary"
                          variant="outlined"
                        />
                      )}
                      {food.nova_group && (
                        <Chip
                          label={`NOVA: ${food.nova_group}`}
                          variant="outlined"
                          color="secondary"
                        />
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Box sx={{ mt: 4, textAlign: 'center' }}>
            {/* Button to trigger suitability check */}
            <Button
              variant="contained"
              color="primary"
              onClick={handleCheckSuitability}
              disabled={loading}
              sx={{ mb: 3 }}
            >
              Check Compatibility with My Preferences
            </Button>
          </Box>

          
        </>
      ) : (
        // Default message when no search has been performed
        <Alert severity="info" sx={{ mt: 2 }}>
          Use the search bar to find food products
        </Alert>
      )}
    </Container>
  );
};

export default CheckSuitabilityPage;