import { useState } from 'react';
import { 
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Grid,
  Radio,
  RadioGroup,
  FormControlLabel
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import SearchBar from '../components/SearchBar';
import { searchFoods } from '../api/foodApi';
import FoodCard from '../components/FoodCard';

const FoodSearch = () => {
  // State management
  const [searchResults, setSearchResults] = useState([]); // Stores search results
  const [selectedFood, setSelectedFood] = useState(null); // Tracks currently selected food
  const [numRecommendations, setNumRecommendations] = useState(5); // Number of recommendations to find
  const [loading, setLoading] = useState(false); // Loading state
  const [error, setError] = useState(null); // Error state
  const navigate = useNavigate(); // Navigation hook

  // Handler for food search
  const handleSearch = async (params) => {
    try {
      setLoading(true);
      setError(null);
      setSelectedFood(null);
      // Call search API
      const data = await searchFoods(params);
      setSearchResults(data.products || []);
      // Show message if no results found
      if (data.products && data.products.length === 0) {
        setError('No food products found');
      }
    } catch (err) {
      setError(err.message);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  // Handler for finding similar foods
  const handleFindSimilar = () => {
    if (selectedFood) {
        // Navigate to similar foods page with selected food ID and recommendation count
        navigate(`/similar-foods/${selectedFood.product_id}?num=${numRecommendations}`);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Page title */}
      <Typography variant="h3" gutterBottom>
        Find Similar Foods
      </Typography>
      
      {/* Search bar component */}
      <SearchBar onSearch={handleSearch} />
      
      {/* Conditional rendering based on state */}
      {loading ? (
        // Loading state
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        // Error state
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      ) : searchResults.length > 0 ? (
        // Search results display
        <>
          <Typography variant="h5" sx={{ mt: 3, mb: 2 }}>
            Search Results
          </Typography>

          {/* Radio group for selecting a food */}
          <RadioGroup
            value={selectedFood?._id || ''}
            onChange={(e) => {
              // Update selected food when radio button changes
              const selected = searchResults.find(food => food._id === e.target.value);
              setSelectedFood(selected);
            }}
          >
            {/* Grid layout for search results */}
            <Grid container spacing={3}>
              {searchResults.map((food) => (
                <Grid item key={food._id} xs={12} sm={6} md={4}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start' }}>
                    {/* Radio button for selection */}
                    <Radio value={food._id} />
                    {/* Food card component */}
                    <FoodCard food={food} />
                  </Box>
                </Grid>
              ))}
            </Grid>
          </RadioGroup>
          
          {/* Selected food controls */}
          {selectedFood && (
            <Box sx={{ mt: 4 }}>
              <Typography variant="h6" gutterBottom>
                Selected: {selectedFood.name}
              </Typography>
              {/* Input for number of recommendations */}
              <TextField
                label="Number of Recommendations"
                type="number"
                value={numRecommendations}
                onChange={(e) => setNumRecommendations(Math.max(1, parseInt(e.target.value) || 5))}
                sx={{ 
                  mr: 2, 
                  width: 150,
                  '& .MuiInputLabel-root': {
                    color: 'black', // Makes label text black
                    fontWeight: 'bold', // Makes label bold
                    '&.Mui-focused': {
                      color: 'black', // Keeps label black when focused
                    },
                  },
                  '& .MuiOutlinedInput-root': {
                    backgroundColor: 'white', // White background for input
                    '& fieldset': {
                      borderColor: 'black', // Black border
                    },
                    '&:hover fieldset': {
                      borderColor: 'black', // Black border on hover
                    },
                    '&.Mui-focused fieldset': {
                      borderColor: 'black', // Black border when focused
                    },
                  },
                }}
                InputLabelProps={{
                  style: {
                    textShadow: '0 0 2px white', // Adds subtle white outline to improve contrast
                  },
                }}
                inputProps={{ min: 1, max: 20 }}
              />
              {/* Button to find similar foods */}
              <Button 
                variant="contained" 
                onClick={handleFindSimilar}
                sx={{ mt: 1 }}
              >
                Find Similar Foods
              </Button>
            </Box>
          )}
        </>
      ) : (
        // Default state when no search has been performed
        <Alert severity="info" sx={{ mt: 2 }}>
          Search for a food product to find similar items
        </Alert>
      )}
    </Container>
  );
};

export default FoodSearch;