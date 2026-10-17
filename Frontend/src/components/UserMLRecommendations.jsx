import { useState, useEffect, useContext } from 'react';
import { 
  Grid, 
  Typography, 
  CircularProgress, 
  Alert, 
  Button, 
  Box,
  Container
} from '@mui/material';
import RecommendationCard from './RecommendationCard';
import RecommendationCountPrompt from './RecommendationCountPrompt';
import { getMLrecommendations } from '../api/recommendationsApi';
import AuthContext from '../context/AuthContext';

// Component for displaying user-specific machine learning (ML) recommendations
const UserMLRecommendations = () => {
  // Access authentication context to check if user is logged in
  const { user, isAuthenticated } = useContext(AuthContext);

  // State variables
  const [recommendations, setRecommendations] = useState([]); // Stores the recommendation data
  const [loading, setLoading] = useState(false); // Tracks loading state (starts false to show prompt first)
  const [error, setError] = useState(null); // Stores any error messages
  const [showPrompt, setShowPrompt] = useState(true); // Stores debug information
  const [numRecommendations, setNumRecommendations] = useState(10); // Controls visibility of recommendation count prompt
  const [debugInfo, setDebugInfo] = useState({}); // Default number of recommendations to fetch

  // Function to fetch recommendations from the API
  const fetchData = async (count) => {
    // Don't proceed if user isn't authenticated or doesn't have an ID
    if (!isAuthenticated || !user?.id) return;
    
    setLoading(true);
    setError(null);
    
    try {
      console.log(`Fetching ${count} ML recommendations for user ${user.id}`);
      const startTime = Date.now();

      // Call API to get ML recommendations
      const response = await getMLrecommendations(user.id, Number(count));
      const endTime = Date.now();
      
      // Store debug information including response time
      setDebugInfo({
        userId: user.id,
        requestedCount: count,
        responseTime: `${endTime - startTime}ms`,
        responseData: response
      });
  
      // Directly use the recommendations array from response
      setRecommendations(response.recommendations || []);
      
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
        Please log in to see ML recommendations.
      </Alert>
    );
  }

  {/* Loading state */}
  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', my: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  {/* Error state */}
  if (error) {
    return (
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
    );
  }

  return (
    <>
      {/* Modal prompt for selecting number of recommendations */}
      {/* Includes title and description to explain the purpose to the user */}
      <RecommendationCountPrompt
        open={showPrompt}
        onClose={() => setShowPrompt(false)}
        onSubmit={handlePromptSubmit}
        defaultValue={numRecommendations}
        title="ML Recommendations"
        description="How many machine learning recommendations would you like to see?"
      />

      {/* Conditional rendering based on whether recommendations exist */}
      {/* Empty state shown when no recommendations are available */}
      {recommendations.length === 0 ? (
        <Box sx={{ my: 2 }}>
          {/* Informational message about empty recommendations */}
          <Typography variant="body1" color="text.secondary" gutterBottom>
            No ML recommendations available yet.
          </Typography>

          {/* Debug information section showing technical details */}
          <Typography 
            variant="body2"
            color="text.secondary"
            sx={{ mb: 3 }}>
            Debug Info: User ID: {debugInfo.userId || 'Not available'} | 
            Requested: {debugInfo.requestedCount || 'Not available'} | 
            Response Time: {debugInfo.responseTime || 'Not available'}
          </Typography>

          {/* Button to trigger getting recommendations */}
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
        /* Non-empty state - when recommendations exist */
        <>
          {/* Header section showing count of recommendations and option to change */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6">
              Showing {recommendations.length} ML recommendations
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

          {/* Grid layout for displaying recommendation cards */}
          <Grid container spacing={3}>
            {/* Map through recommendations array to render each item */}
            {recommendations.map((food, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={food?.product_id || food?.id || index}>

                {/* Individual recommendation card component */}
                <RecommendationCard food={food} />
              </Grid>
            ))}
          </Grid>
        </>
      )}
    </>
  );
};

export default UserMLRecommendations;