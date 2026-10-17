import { Card, CardContent, Typography, Button } from '@mui/material';
import { Link } from 'react-router-dom';

const RecommendationCard = ({ food }) => {
  // Extracts the food name with fallback options
  const getName = () => {
    return food?.name || food?.product_name || food?.title || 'Unnamed Food Item';
  };

  const getDescription = () => {
    // Extracts the food description with fallback options
    return food?.description || food?.ingredients || food?.product_description || 'No description available';
  };

  const getId = () => {
    // Extracts the food ID with fallback options
    return food?._id || food?.product_id || food?.id;
  };

  return (
    // Card container with hover effects and custom styling
    <Card
      elevation={3}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderRadius: 3,
        p: 2,
        backgroundColor: '#fffbe6',
        transition: 'transform 0.25s ease-in-out, box-shadow 0.25s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 20px rgba(0,0,0,0.1)',
        },
      }}
    >
      <CardContent sx={{ flexGrow: 1 }}>
        {/* Food name with custom typography styling */}
        <Typography 
          gutterBottom 
          variant="h6" 
          component="h3" 
          sx={{ fontWeight: 600, color: '#333', mb: 1 }}
        >
          {getName()}
        </Typography>

        {/* Truncated description with ellipsis for overflow */}
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            mb: 2,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {getDescription()?.substring(0, 100)}...
        </Typography>
        
        {/* View Details button - disabled if no ID available */}
        <Button
          component={Link}
          to={`/food/${getId()}`}
          variant="contained"
          size="small"
          fullWidth
          disabled={!getId()}
          sx={{ mt: 'auto' }}
        >
          View Details
        </Button>
      </CardContent>
    </Card>
  );
};

export default RecommendationCard;
