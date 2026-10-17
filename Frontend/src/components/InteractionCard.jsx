import { Card, CardContent, Typography, Chip, Box, IconButton, Tooltip } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { format } from "date-fns";

// Function to determine the color and label of interaction based on type
const getInteractionProps = (type) => {
  const lowerType = type.toLowerCase();
  
  if (lowerType === "viewed") {
    return {
      label: "Viewed",
      sx: { 
        backgroundColor: 'lightblue', 
        color: 'rgba(0, 0, 0, 0.87)'
      },
      variant: 'filled'
    };
  }
  
  if (lowerType === "favorited" || lowerType === "added_to_favorites") {
    return {
      label: "Added to favorites",
      sx: { 
        backgroundColor: 'yellow',
        color: 'rgba(0, 0, 0, 0.87)'
      },
      variant: 'filled'
    };
  }
  
  if (lowerType === "liked") {
    return {
      label: "Liked",  // Capitalized
      color: "success"
    };
  }
  
  if (lowerType === "disliked") {
    return {
      label: "Disliked",  // Capitalized
      color: "error"
    };
  }
  
  return {
    label: type,
    color: "primary"
  };
};

const InteractionCard = ({ interaction, onDelete }) => {
  const chipProps = getInteractionProps(interaction.interaction_type);

  return (
    <Card sx={{ mb: 2 }}>
      <CardContent>
        {/* Product name and delete action */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" gutterBottom>
            {interaction.product_name}
          </Typography>
          
          <Tooltip title="Click to delete this interaction" arrow>
            <IconButton 
              onClick={() => onDelete(interaction._id)}
              aria-label="delete interaction"
              color="error"
              sx={{
                '&:hover': {
                  backgroundColor: 'rgba(255, 0, 0, 0.1)'
                }
              }}
            >
              <DeleteIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {/* Interaction details */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1 }}>
          <Chip {...chipProps} />
          
          <Typography variant="body2" color="text.secondary">
            {format(new Date(interaction.timestamp), "PPpp")}
          </Typography>
        </Box>

        {/* Help text */}
        <Typography 
          variant="caption" 
          color="text.disabled"
          sx={{ display: { xs: 'none', sm: 'block' } }}
        >
          Click the red bin icon to the right to remove this interaction
        </Typography>
      </CardContent>
    </Card>
  );
};

export default InteractionCard;