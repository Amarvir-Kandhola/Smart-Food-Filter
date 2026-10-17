import { useState, useEffect, useContext } from 'react';
import { 
  Container, 
  Grid, 
  Typography, 
  CircularProgress, 
  Alert, 
  Box, 
  Button,
  TextField,
  MenuItem,
  Stack
} from '@mui/material';
import FoodCard from '../components/FoodCard';
import { browseFoods } from '../api/foodApi';
import AuthContext from '../context/AuthContext';

const BrowseFoods = () => {
  // State for storing the list of foods
  const [foods, setFoods] = useState([]);
  // State to track loading status
  const [loading, setLoading] = useState(true);
  // State to store any error messages
  const [error, setError] = useState(null);
  // State for pagination - current page number
  const [page, setPage] = useState(1);
  // State for pagination - number of items per page
  const [itemsPerPage, setItemsPerPage] = useState(12);
  // Get user authentication context
  const { user, token } = useContext(AuthContext);

  // Effect hook to fetch foods when page or itemsPerPage changes
  useEffect(() => {
    const fetchFoods = async () => {
      try {
        setLoading(true);
        setError(null);
        // Calculate skip value for pagination
        const skip = (page - 1) * itemsPerPage;
        // Fetch foods from API
        const data = await browseFoods(itemsPerPage, skip);
        // Update foods state with fetched data
        setFoods(data.foods || []);
      } catch (err) {
        // Handle any errors during fetch
        setError(err.message || 'Failed to load foods');
      } finally {
        // Set loading to false when operation completes
        setLoading(false);
      }
    };

    fetchFoods();
  }, [page, itemsPerPage]);

  // Handler for navigating to next page
  const handleNextPage = () => setPage(p => p + 1);
  // Handler for navigating to previous page (won't go below 1)
  const handlePrevPage = () => setPage(p => Math.max(1, p - 1));

  // Handler for changing items per page
  const handleItemsPerPageChange = (e) => {
    const newValue = Number(e.target.value);
    if (!isNaN(newValue)) {
      // Update items per page and reset to first page
      setItemsPerPage(newValue);
      setPage(1);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Page title */}
      <Typography variant="h4" gutterBottom>Browse Foods</Typography>
      
      {/* Controls for pagination and items per page */}
      <Stack direction="row" spacing={2} sx={{ mb: 3 }}>
        {/* Dropdown to select items per page */}
        <TextField
          select
          label="Items per page"
          value={itemsPerPage}
          onChange={handleItemsPerPageChange}
          sx={{
            width: 180,
            backgroundColor: 'background.paper',
            borderRadius: 1,
            boxShadow: 1,
            '& .MuiInputLabel-root': {
              fontWeight: 'bold',
              color: 'text.primary',
            },
            '& .MuiOutlinedInput-root': {
              '& fieldset': {
                borderColor: '#ccc',
              },
              '&:hover fieldset': {
                borderColor: 'primary.main',
              },
              '&.Mui-focused fieldset': {
                borderColor: 'primary.main',
              },
            },
          }}
        >
          {/* Options for items per page */}
          {[6, 12, 24, 48, 96].map(option => (
            <MenuItem key={option} value={option}>{option}</MenuItem>
          ))}
        </TextField>
        
        {/* Pagination buttons */}
        <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
          <Button 
            variant="contained" 
            onClick={handlePrevPage}
            disabled={page === 1}
          >
            Previous
          </Button>
          <Button
            variant="contained"
            onClick={handleNextPage}
            disabled={foods.length < itemsPerPage}
          >
            Next
          </Button>
        </Box>
      </Stack>

      {/* Conditional rendering based on state */}
      {loading ? (
        // Show loading spinner when data is being fetched
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        // Show error message if there's an error
        <Alert severity="error">{error}</Alert>
      ) : foods.length === 0 ? (
        // Show info message if no foods are found
        <Alert severity="info">No foods found</Alert>
      ) : (
        // Display grid of food cards when data is loaded
        <Grid container spacing={3}>
          {foods.map(food => (
            <Grid item key={food.product_id} xs={12} sm={6} md={4} lg={3}>
              {/* FoodCard component for each food item */}
              <FoodCard food={food} user={user} token={token} />
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default BrowseFoods;