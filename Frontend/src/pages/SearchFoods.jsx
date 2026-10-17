import { useState } from 'react';
import { 
  Container,
  Typography,
  Grid,
  CircularProgress,
  Alert,
  Box
} from '@mui/material';
import { searchFoods } from '../api/foodApi';
import SearchBar from '../components/SearchBar';
import FoodCard from '../components/FoodCard';

const SearchFoods = () => {
  // State management
  const [results, setResults] = useState([]); // Stores search results
  const [loading, setLoading] = useState(false); // Tracks loading state
  const [error, setError] = useState(null); // Stores error messages

  // Handles the food search operation
  const handleSearch = async (params) => {
    try {
      setLoading(true); // Set loading state
      setError(null); // Clear previous errors
      const data = await searchFoods(params); // API call to search foods
      setResults(data.products || []); // Update results state
    } catch (err) { 
      setError(err.message); // Set error message
      setResults([]); // Clear results on error
    } finally {
      setLoading(false); // Reset loading state
    }
  };

  return (
    // Main container with max width and vertical padding
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Page title */}
      <Typography variant="h3" gutterBottom>
        Search Foods
      </Typography>
      
      {/* Search bar component */}
      <SearchBar onSearch={handleSearch} />
      
      {/* Conditional rendering based on state */}
      {loading ? (
        // Loading state - shows circular progress indicator
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        // Error state - shows error alert
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      ) : results.length > 0 ? (
        // Results state - shows grid of food cards
        <Grid container spacing={3} sx={{ mt: 2 }}>
          {results.map((food) => (
            <Grid item key={food._id || food.product_id} xs={12} sm={6} md={4}>
              <FoodCard food={food} />
            </Grid>
          ))}
        </Grid>
      ) : (
        // Default state - shows info prompt when no search performed
        <Alert severity="info" sx={{ mt: 2 }}>
          Use the search bar to find food products
        </Alert>
      )}
    </Container>
  );
};

export default SearchFoods;