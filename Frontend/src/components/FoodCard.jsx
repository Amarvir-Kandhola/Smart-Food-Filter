import { Card, CardContent, Typography, Chip, Stack, Button, IconButton, Snackbar, Alert } from '@mui/material';
import { Link } from 'react-router-dom';
import { Favorite, FavoriteBorder, ThumbUp, ThumbDown, Visibility } from '@mui/icons-material';
import { useState } from 'react';
import { logInteraction } from '../api/interactionsApi';

// FoodCard component to display food details with interaction options
const FoodCard = ({ food, user, token, selectable = false, onSelect, selected = false }) => {
  const [interactionState, setInteractionState] = useState({
    liked: false, // State to track if the product is liked
    disliked: false, // State to track if the product is disliked
    favorite: false // State to track if the product is added to favorites
  });

  // State for displaying snackbar messages
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' 
  });

  // Use food_id if product_id is missing
  const productId = food.product_id || food.food_id;

  if (!productId) { // Check the combined productId value
    console.error('FoodCard: Missing product identifier', {
      food_id: food.food_id,
      product_id: food.product_id,
      product_name: food.product_name
    }); // Log error with additional information about the product
    return null; // Return null if no valid product identifier is found
  }

  const handleInteraction = async (type) => {
    if (!user || !token) { 
      setSnackbar({ // Display a warning message if user or token is missing
        open: true,
        message: 'Please log in to interact with products',
        severity: 'warning'
      });
      return;
    }

    try {
      await logInteraction(
        parseInt(user.id, 10), // Convert user ID to integer
        productId, // Use the valid product ID
        food.product_name, // Product name for interaction logging
        type, // Type of interaction (liked, disliked, added_to_favorites)
        token // Authentication token
      );

      // Update UI state based on the interaction type
      setInteractionState(prev => ({
        ...prev,
        ...(type === 'liked' && { liked: !prev.liked, disliked: false }),
        ...(type === 'disliked' && { disliked: !prev.disliked, liked: false }),
        ...(type === 'added_to_favorites' && { favorite: !prev.favorite })
      }));

      setSnackbar({
        open: true,
        message: getInteractionMessage(type, interactionState), // Get the appropriate message based on interaction type
        severity: 'success'
      });
      
    } catch (error) {
      console.error('Interaction failed:', error); // Log any errors that occur during interaction logging
      setSnackbar({
        open: true,
        message: error.response?.data?.detail || error.message || 'Failed to log interaction',
        severity: 'error'
      });
    }
  };

  const getInteractionMessage = (type, currentState) => {
    switch(type) {
      case 'viewed':
        return 'Product viewed'; // Message for viewing the product
      case 'liked':
        return currentState.liked ? 'Like removed' : 'Product liked'; // Message based on like state
      case 'disliked':
        return currentState.disliked ? 'Dislike removed' : 'Product disliked'; // Message based on dislike state
      case 'added_to_favorites':
        return currentState.favorite ? 'Removed from favorites' : 'Added to favorites'; // Message based on favorite state
      default:
        return 'Action completed'; // Default message for any other interaction type
    }
  };

  const handleCardClick = () => {
    if (selectable && onSelect) {
      onSelect(food); // Call the onSelect function if the card is selectable and an onSelect callback is provided
    }
  };

  return (
    <>
      <Card 
  sx={{ 
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    p: 2,
    borderRadius: 3,
    border: selected ? '2px solid #1976d2' : '1px solid #e0e0e0',
    backgroundColor: '#fffbe6',
    boxShadow: selected ? '0 0 0 2px #1976d2' : '0px 2px 8px rgba(0,0,0,0.05)',
    transition: 'transform 0.2s, box-shadow 0.3s',
    '&:hover': {
      transform: 'scale(1.02)',
      boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
    },
    cursor: selectable ? 'pointer' : 'default',
    position: 'relative'
  }}
  onClick={handleCardClick}
>
  <CardContent sx={{ flexGrow: 1 }}>
    {/* Content area where product name, nutrition score, and interaction buttons are placed */}
    <Typography 
      variant="h6" 
      gutterBottom 
      sx={{ minHeight: '64px', fontWeight: 600, color: '#333' }}
    >
      {/* Display the product's name or a default message if no name is provided */}
      {food.product_name || food.name || 'Unknown Product'}
    </Typography>

    {food.nutriscore_grade && (
      <Chip 
        label={`Nutri-Score: ${food.nutriscore_grade.toUpperCase()}`} // Chip displaying nutrition score
        sx={{ mb: 2 }}
        color="primary"
        variant="outlined"
      />
    )}

    {/* Button to view product details */}
    <Button
      component={Link}
      to={`/food/${productId}`}
      variant="contained"
      fullWidth
      size="small"
      startIcon={<Visibility />}
      onClick={(e) => {
        e.stopPropagation();
        handleInteraction('viewed');
      }}
      sx={{ mb: 2 }}
    >
      View Details
    </Button>

    {/* Interaction buttons for like, dislike, and adding to favorites */}
    {user && token && (
      <Stack direction="row" spacing={1} justifyContent="center">
        <IconButton
          color={interactionState.liked ? 'primary' : 'default'}
          onClick={(e) => {
            e.stopPropagation();
            handleInteraction('liked');
          }}
          aria-label="like"
        >
          <ThumbUp />
        </IconButton>

        <IconButton
          color={interactionState.disliked ? 'error' : 'default'}
          onClick={(e) => {
            e.stopPropagation();
            handleInteraction('disliked');
          }}
          aria-label="dislike"
        >
          <ThumbDown />
        </IconButton>

        <IconButton
          color={interactionState.favorite ? 'secondary' : 'default'}
          onClick={(e) => {
            e.stopPropagation();
            handleInteraction('added_to_favorites');
          }}
          aria-label="favorite"
        >
          {interactionState.favorite ? <Favorite /> : <FavoriteBorder />}
        </IconButton>
      </Stack>
    )}
  </CardContent>
</Card>

      {/* Snackbar to display messages */}
      <Snackbar
        open={snackbar.open} // If snackbar is open, show it
        autoHideDuration={4000} // Hide the snackbar after 4 seconds
        onClose={() => setSnackbar(prev => ({...prev, open: false}))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {/* Display the snackbar message */}
        <Alert 
          severity={snackbar.severity} 
          sx={{ width: '100%' }}
          onClose={() => setSnackbar(prev => ({...prev, open: false}))}
        > 
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default FoodCard;