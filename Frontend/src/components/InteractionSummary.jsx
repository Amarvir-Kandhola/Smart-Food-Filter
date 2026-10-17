import { Box, Typography, Chip } from "@mui/material";


const InteractionSummary = ({ interactions }) => {
  // Helper function to count interactions by type
  const countByType = (type) => {
    return interactions.filter(i => i.interaction_type.toLowerCase() === type.toLowerCase()).length;
  };

  return (
    <Box sx={{ mb: 4 }}>
      {/* Section title */}
      <Typography variant="h6" gutterBottom>
        Interaction Summary
      </Typography>

      {/* Summary chips container with responsive layout */}
      <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
        {/* Total interactions chip with custom styling */}
        <Chip 
          label={`Total: ${interactions.length}`} 
          sx={{ backgroundColor: 'pink', color: 'rgba(0, 0, 0, 0.87)' }} 
        />

        {/* Viewed interactions chip with custom styling */}
        <Chip 
          label={`Viewed: ${countByType("viewed")}`} 
          sx={{ backgroundColor: 'lightblue', color: 'rgba(0, 0, 0, 0.87)' }} 
        />

        {/* Liked interactions chip with success color */}
        <Chip label={`Liked: ${countByType("liked")}`} color="success" />

        {/* Disliked interactions chip with error color */}
        <Chip label={`Disliked: ${countByType("disliked")}`} color="error" />

        {/* Favorites chip with custom styling */}
        <Chip 
          label={`Favorites: ${countByType("added_to_favorites")}`} 
          sx={{ backgroundColor: 'yellow', color: 'rgba(0, 0, 0, 0.87)' }} 
        />
      </Box>
    </Box>
  );
};

export default InteractionSummary;