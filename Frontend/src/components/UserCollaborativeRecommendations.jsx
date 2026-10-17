import { useEffect, useState, useContext } from 'react';
import { 
  Grid, 
  Typography, 
  CircularProgress, 
  Alert, 
  Button, 
  Box 
} from '@mui/material';
import RecommendationCard from './RecommendationCard';
import RecommendationCountPrompt from './RecommendationCountPrompt';
import { getCollaborativeRecommendations } from '../api/recommendationsApi';
import AuthContext from '../context/AuthContext';

// Component for displaying user-specific collaborative filtering recommendations
const UserCollaborativeRecommendations = () => {
  // Access authentication context to check if user is logged in
  const { user, isAuthenticated } = useContext(AuthContext);

  // State variables
  const [recommendations, setRecommendations] = useState([]); // Stores the recommendation data
  const [loading, setLoading] = useState(false); // Tracks loading state (starts false to show prompt first)
  const [error, setError] = useState(null); // Stores any error messages
  const [debugInfo, setDebugInfo] = useState({}); // Stores debug information
  const [showPrompt, setShowPrompt] = useState(true); // Controls visibility of recommendation count prompt
  const [numRecommendations, setNumRecommendations] = useState(5); // Default number of recommendations to fetch

  // Function to fetch recommendations from the API
  const fetchData = async (count) => {
    // Don't proceed if user isn't authenticated or doesn't have an ID
    if (!isAuthenticated || !user?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      console.log(`Fetching ${count} recommendations for user ${user.id}`);
      const startTime = Date.now();

      // Call API to get collaborative recommendations
      const response = await getCollaborativeRecommendations(user.id, Number(count));
      const endTime = Date.now();
      
      // Store debug information including response time
      setDebugInfo({
        userId: user.id,
        responseTime: `${endTime - startTime}ms`,
        responseData: response
      });

      // Process different possible response formats from the API
      let recommendationsData = [];
      if (response?.recommended_foods) {
        recommendationsData = response.recommended_foods;
      } else if (Array.isArray(response)) {
        recommendationsData = response;
      } else if (response?.recommendations) {
        recommendationsData = response.recommendations;
      } else if (response?.data) {
        recommendationsData = response.data;
      }

      // Update recommendations state with processed data
      setRecommendations(recommendationsData || []);
    } catch (err) {
      console.error('Recommendation fetch error:', err);
      setError(err.toString());
      setShowPrompt(true); // Show prompt again if there's an error
    } finally {
      setLoading(false);
    }
  };

  // Handler for when user submits the recommendation count prompt
  const handlePromptSubmit = (count) => {
    const num = Number(count);
    setNumRecommendations(num);
    fetchData(num);
  };

  // Show message if user isn't authenticated
  if (!isAuthenticated) {
    return (
      <Alert severity="info" sx={{ my: 2 }}>
        Please log in to see personalized recommendations.
      </Alert>
    );
  }

  return (
    <>
      {/* Modal prompt for selecting number of recommendations */}
      <RecommendationCountPrompt
        open={showPrompt}
        onClose={() => setShowPrompt(false)}
        onSubmit={handlePromptSubmit}
        defaultValue={numRecommendations}
      />

      {/* Loading state */}
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
          <CircularProgress />
        </Box>
      ) : 
      
      /* Error state */
      error ? (
        <Alert severity="error" sx={{ my: 2 }}>
          Error loading recommendations: {error}
          <Button 
            variant="outlined" 
            onClick={() => setShowPrompt(true)} 
            sx={{ mt: 2, ml: 2 }}
          >
            Retry
          </Button>
        </Alert>
      ) : 
      
      /* Empty recommendations state */
      recommendations.length === 0 ? (
        <Box sx={{ my: 2 }}>
          <Typography variant="body1" color="text.secondary" gutterBottom>
            No collaborative recommendations available yet.
          </Typography>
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
      ) : 
      
      /* Success state - display recommendations */
      (
        <>
          {/* Header with recommendation count and option to change it */}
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

          {/* Grid layout for recommendation cards */}
          <Grid container spacing={3}>
            {recommendations.map((food, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={food?._id || food?.product_id || food?.id || index}>
                <RecommendationCard food={food} />
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </>
  );
};

export default UserCollaborativeRecommendations;