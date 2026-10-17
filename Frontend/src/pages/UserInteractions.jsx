import { useContext, useState, useEffect } from "react";
import { Typography, Container, Box, Button, CircularProgress, Alert } from "@mui/material";
import { useNavigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";
import InteractionSummary from "../components/InteractionSummary";
import InteractionList from "../components/InteractionList";
import { fetchUserInteractions, deleteInteraction } from "../api/interactionsApi";

const UserInteractions = () => {
  // Access user and fetchUserInteractions function from AuthContext
  const { user, token } = useContext(AuthContext);

  // Local state to manage user interactions, loading status, and error messages
  const [interactions, setInteractions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Hook to programmatically navigate to different pages
  const navigate = useNavigate();

  // Fetch the user's interactions when the component mounts or when user changes
  useEffect(() => {
    if (user?.id) {
      const loadInteractions = async () => {
        setLoading(true); // Start loading spinner
        const result = await fetchUserInteractions(user.id, token); // Fetch interactions from backend
        setLoading(false); // Stop loading spinner

        if (result.success) {
          // Successfully fetched interactions
          setInteractions(result.data.interactions || []);
        } else {
          // Error occurred while fetching interactions
          setError(result.message);
        }
      };
      loadInteractions();
    }
  }, [user, token]);

  const handleDeleteInteraction = async (interactionId) => {
    try {
      await deleteInteraction(interactionId, token);
      setInteractions(prev => prev.filter(i => i._id !== interactionId));
    } catch (error) {
      setError(error.message);
    }
  };

  return (
    <Container maxWidth="md">
      {/* Page header and back button */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 3 }}>
        <Typography variant="h4">Your Interactions</Typography>
        <Button variant="contained" onClick={() => navigate("/profile")}>
          Back to Profile
        </Button>
      </Box>

      {/* Display error message if there is an error */}
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* Show loading spinner while fetching data */}
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          {/* Show interaction summary and list when data is loaded */}
          <InteractionSummary interactions={interactions} />
          <InteractionList
          interactions={interactions} 
          onDelete={handleDeleteInteraction} 
          />
        </>
      )}
    </Container>
  );
};

export default UserInteractions;