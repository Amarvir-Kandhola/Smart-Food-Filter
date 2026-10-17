import { Grid } from '@mui/material';
import FoodCard from './FoodCard';

const RecommendationList = ({ recommendations }) => {
  // Normalize the data structure first
  const normalizedRecommendations = recommendations.map(item => ({
    ...item,
    product_id: item.product_id || item.food_id, // Use food_id if product_id missing
    product_name: item.product_name || item.name || 'Unknown Product', // Use name if product_name or name is missing
    nutriscore_grade: item.nutriscore_grade || item.nutriscore || 'Unknown', // Ensure nutriscore_grade exists, otherwise use unknown
    ingredients: item.ingredients || []
  })).filter(item => item.product_id); // Only include items with an ID

  if (normalizedRecommendations.length === 0) {
    // Log a warning to the console if no valid recommendations are found.
    console.warn('No valid recommendations - raw data:', recommendations);
  }

  return (
    // Main grid container with consistent spacing between items
    <Grid container spacing={3}>
      {/* Map through normalized recommendations array to render food cards */}
      {normalizedRecommendations.map((food) => (
        // Responsive grid item - full width on mobile, half on small, third on medium+ screens 
        <Grid item key={food.product_id} xs={12} sm={6} md={4}>
          {/* FoodCard component displaying individual food recommendation */}
          <FoodCard 
            food={food} // Pass food data as prop
            key={food.product_id} // Unique key for React reconciliation
          />
        </Grid>
      ))}
    </Grid>
  );
};

export default RecommendationList;