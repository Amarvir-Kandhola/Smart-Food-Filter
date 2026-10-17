import { Container, Typography, Box } from '@mui/material';
import UserCollaborativeRecommendations from '../components/UserCollaborativeRecommendations';

// Main component for displaying collaborative recommendations
const CollaborativeRecommendations = () => {
  return (
    // Main container with padding
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header section with title and description */}
      <Box sx={{ mb: 4 }}>
        {/* Page title */}
        <Typography variant="h4" component="h1" gutterBottom>
          AI-Powered Collaborative Recommendations
        </Typography>
        {/* Page description/subtitle */}
        <Typography variant="body1" color="text.secondary">
          Discover foods recommended based on similar users' preferences and interactions
        </Typography>
      </Box>

      {/* Component that displays the actual recommendations */}
      <UserCollaborativeRecommendations />
    </Container>
  );
};

export default CollaborativeRecommendations;