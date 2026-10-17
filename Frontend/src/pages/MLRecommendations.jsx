import { Container, Typography, Box } from '@mui/material';
import UserMLRecommendations from '../components/UserMLRecommendations';

// Machine Learning Recommendations Page Component
const MLRecommendations = () => {
  return (
    // Main container with padding and max width
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* Header section with title and description */}
      <Box sx={{ mb: 4 }}>
        {/* Page title */}
        <Typography variant="h4" component="h1" gutterBottom>
          AI-Powered Machine Learning Recommendations
        </Typography>
        {/* Page subtitle/description */}
        <Typography variant="body1" color="text.secondary">
          Discover foods recommended based on your past interactions
        </Typography>
      </Box>

      {/* Machine learning recommendations component */}
      <UserMLRecommendations />
    </Container>
  );
};

export default MLRecommendations; 