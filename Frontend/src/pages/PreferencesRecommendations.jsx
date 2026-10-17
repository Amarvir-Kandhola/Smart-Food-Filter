import { useState, useEffect, useContext } from 'react';
import { Container, Grid, Typography, CircularProgress, Alert, Box, Button } from '@mui/material';
import FoodCard from '../components/FoodCard';
import RecommendationCountPrompt from '../components/RecommendationCountPrompt';
import { getBasicRecommendations } from '../api/recommendationsApi';
import AuthContext from '../context/AuthContext';

const PreferencesRecommendations = () => {
  // State management
  const [recommendations, setRecommendations] = useState([]); // Stores recommendation data
  const [loading, setLoading] = useState(false); // Tracks loading state
  const [error, setError] = useState(null); // Stores error messages
  const [showPrompt, setShowPrompt] = useState(true); // Controls visibility of count prompt
  const [numRecommendations, setNumRecommendations] = useState(10); // Default recommendation count
  const { user, token } = useContext(AuthContext); // User authentication context

  // Fetches recommendations based on user preferences
  const fetchRecommendations = async (count) => {
    if (!user || !token) return; // Only fetch if user is authenticated
    
    try {
      setLoading(true);
      setError(null);
      // API call to get recommendations
      const data = await getBasicRecommendations(user.id, token, count);
      setRecommendations(data.recommendations || []); // Update recommendations state
    } catch (err) {
      setError(err.message || 'Failed to load recommendations');
      setShowPrompt(true); // Show prompt again on error
    } finally {
      setLoading(false); // Reset loading state
    }
  };

  // Handler for when user submits the recommendation count prompt
  const handlePromptSubmit = (count) => {
    const num = Number(count);
    setNumRecommendations(num); // Update recommendation count
    fetchRecommendations(num); // Fetch recommendations with new count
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
    return (
      <Alert severity="error" sx={{ my: 2 }}>
        {error}
        <Button 
          variant="outlined" 
          onClick={() => setShowPrompt(true)} // Allow retry
          sx={{ mt: 2, ml: 2 }}
        >
          Retry
        </Button>
      </Alert>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Dialog prompt for selecting number of recommendations */}
      <RecommendationCountPrompt
        open={showPrompt}
        onClose={() => setShowPrompt(false)}
        onSubmit={handlePromptSubmit}
        defaultValue={numRecommendations}
        title="Preference-Based Recommendations"
        description="How many recommendations would you like based on your dietary preferences?"
      />

      {/* Page header */}
      <Typography variant="h4" gutterBottom>
        Personalized Food Recommendations
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" gutterBottom>
        Based on your dietary preferences and restrictions
      </Typography>

      {/* Conditional rendering based on recommendations availability */}
      {recommendations.length === 0 ? (
        // No recommendations state
        <Box sx={{ my: 2 }}>
          <Alert severity="info" sx={{ mb: 3 }}>  {/* Added margin-bottom */}
            No recommendations found. Try adjusting your preferences.
          </Alert>
          <Button 
            variant="contained" // Changed to 'contained' for solid fill
            onClick={() => setShowPrompt(true)}
            sx={{
              backgroundColor: '#4caf50', // Solid green background
              color: 'white', // White text for contrast
              fontWeight: 'bold',
              border: '2px solid #388e3c', // Darker green border
              '&:hover': {
                backgroundColor: '#388e3c', // Darker green on hover
                border: '2px solid #2e7d32',
                transform: 'translateY(-1px)', // Slight lift effect
              },
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
              textTransform: 'none',
              px: 3,
              py: 1.5, // Slightly taller for better clickability
              borderRadius: 1,
              transition: 'all 0.2s ease-in-out' // Smooth hover animation
            }}
          >
            Get Recommendations
          </Button>
        </Box>
      ) : (
        // Recommendations display
        <>
          {/* Recommendations header with count and change button */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Showing {recommendations.length} recommendations
            </Typography>
            <Button 
              variant="contained"
              onClick={() => setShowPrompt(true)}
              sx={{
                backgroundColor: '#fff',
                color: '#e65100', // Orange-700 color
                fontWeight: 'bold',
                border: '2px solid #e65100',
                '&:hover': {
                  backgroundColor: '#ffe0b2', // Light orange
                  border: '2px solid #e65100'
                },
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                textTransform: 'none', // Maintains original text casing
                px: 3, // Horizontal padding
                py: 1, // Vertical padding
                borderRadius: 1 // Slightly rounded corners
              }}
            >
              Change Count
            </Button>
          </Box>

          {/* Grid layout for food cards */}
          <Grid container spacing={3}>
            {recommendations.map((food) => (
              <Grid item key={food.product_id} xs={12} sm={6} md={4}>
                <FoodCard food={food} />
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </Container>
  );
};

export default PreferencesRecommendations;