import { useState, useEffect } from 'react';
import { 
  Container,
  Typography,
  Box,
  CircularProgress,
  Alert,
  Button
} from '@mui/material';
import { useParams, useNavigate } from 'react-router-dom';
import { getTfidfRecommendations } from '../api/recommendationsApi';
import RecommendationList from '../components/RecommendationList';

const SimilarFoods = () => {  
  // Get product_id from URL parameters
  const { product_id } = useParams();
  // Get query parameters from URL
  const [searchParams] = useState(new URLSearchParams(window.location.search));

  // State management
  const [numRecommendations, setNumRecommendations] = useState(5); // Default recommendation count
  const [recommendations, setRecommendations] = useState([]); // Stores recommendations
  const [loading, setLoading] = useState(true); // Tracks loading state
  const [error, setError] = useState(null); // Stores error messages
  const navigate = useNavigate(); // Navigation hook

  // Effect hook to fetch recommendations when component mounts or params change
  useEffect(() => {
    // Get number of recommendations from URL params or use default
    const num = parseInt(searchParams.get('num')) || 5;
    setNumRecommendations(num);

    const fetchRecommendations = async () => {
      try {
        setLoading(true);
        setError(null);
        // Fetch recommendations using TF-IDF algorithm
        const data = await getTfidfRecommendations(product_id, num);
        setRecommendations(data.recommendations || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    // Only fetch if product_id exists
    if (product_id) {
      fetchRecommendations();
    }
  }, [product_id, searchParams]);

  return (
    // Main container with max width and vertical padding
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header section with title and back button */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h3">
          Similar Foods
        </Typography>
        <Button 
          variant="contained"
          onClick={() => navigate('/find-similar')}
          sx={{
            backgroundColor: '#fff',
            color: '#e65100', // Orange-700 color
            fontWeight: 'bold',
            border: '2px solid #e65100',
            '&:hover': {
              backgroundColor: '#ffe0b2', // Light orange
              border: '2px solid #e65100'
            },
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}
        >
          Back to Search
        </Button>
      </Box>

      {/* Conditional rendering based on state */}
      {loading ? (
        // Loading state - shows circular progress indicator
        <Box display="flex" justifyContent="center" mt={4}>
          <CircularProgress />
        </Box>
      ) : error ? (
        // Error state - shows error alert
        <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>
      ) : recommendations.length > 0 ? (
        // Results state - shows list of recommendations
        <RecommendationList recommendations={recommendations} />
      ) : (
        // Empty state - shows info message when no recommendations found
        <Alert severity="info" sx={{ mt: 2 }}>
          No similar foods found
        </Alert>
      )}
    </Container>
  );
};

export default SimilarFoods;  