import { Box, Typography } from "@mui/material";
import InteractionCard from "./InteractionCard";

const InteractionList = ({ interactions, onDelete }) => {
  // Render empty state message if no interactions exist
  if (!interactions || interactions.length === 0) {
    return (
      <Typography variant="body1" sx={{ mt: 2 }}>
        No interactions found.
      </Typography>
    );
  }

  // Render list of interaction cards
  return (
    <Box>
      {interactions.map((interaction) => (
        <InteractionCard
          key={`${interaction.product_id}-${interaction.timestamp}`}
          interaction={interaction}
          onDelete={onDelete}
        />
      ))}
    </Box>
  );
};

export default InteractionList;