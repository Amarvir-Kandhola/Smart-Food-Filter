import { useContext, useState, useEffect } from "react";
import { 
  Container,
  Typography,
  Button,
  TextField,
  Checkbox,
  FormControlLabel,
  FormGroup,
  Paper,
  Box,
  Alert
} from "@mui/material";
import { useNavigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";

// Constants for dietary options and allergens
const DIETARY_OPTIONS = [
  "vegetarian",
  "vegan",
  "pescatarian",
  "gluten-free",
  "dairy-free",
  "nut-free",
  "kosher",
  "halal",
  "keto",
  "paleo"
];

const COMMON_ALLERGENS = [
  "peanuts",
  "tree nuts",
  "nuts",
  "milk",
  "eggs",
  "wheat",
  "gluten",
  "soy",
  "fish",
  "shellfish"
];

const UpdatePreferences = () => {
  // Get user data and methods from authentication context
  const { user, fetchUserPreferences, updateUserPreferences } = useContext(AuthContext);
  // State management
  const [preferences, setPreferences] = useState({
    dietary_restrictions: [], // Stores selected dietary restrictions
    allergens: [], // Stores selected allergens
    disliked_ingredients: "" // Stores comma-separated disliked ingredients
  });
  const [loading, setLoading] = useState(false); // Tracks loading state
  const [error, setError] = useState(null); // Stores error messages
  const [success, setSuccess] = useState(false); // Tracks success state
  const navigate = useNavigate(); // Navigation hook

  // Effect hook to load user preferences when component mounts
  useEffect(() => {
    if (user?.id) {
      const loadPreferences = async () => {
        setLoading(true);
        const result = await fetchUserPreferences(user.id);
        setLoading(false);
        if (result.success) {
          setPreferences({
            dietary_restrictions: result.data.preferences?.dietary_restrictions || [],
            allergens: result.data.preferences?.allergens || [],
            disliked_ingredients: result.data.preferences?.disliked_ingredients?.join(", ") || ""
          });
        } else {
          setError(result.message);
        }
      };
      loadPreferences();
    }
  }, [user, fetchUserPreferences]);

  // Handles checkbox changes for dietary restrictions and allergens
  const handleCheckboxChange = (type, value) => (event) => {
    setPreferences(prev => {
      const currentItems = [...prev[type]];
      if (event.target.checked) {
        currentItems.push(value);
      } else {
        const index = currentItems.indexOf(value);
        if (index > -1) {
          currentItems.splice(index, 1);
        }
      }
      return { ...prev, [type]: currentItems };
    });
  };

  // Handles changes to disliked ingredients text field
  const handleDislikedChange = (event) => {
    setPreferences(prev => ({
      ...prev,
      disliked_ingredients: event.target.value
    }));
  };

  // Handles form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    
    // Format preferences for API submission
    const preferencesToSend = {
      dietary_restrictions: preferences.dietary_restrictions,
      allergens: preferences.allergens,
      disliked_ingredients: preferences.disliked_ingredients
        .split(",")
        .map(item => item.trim())
        .filter(item => item)
    };

    // Send updated preferences to API
    const result = await updateUserPreferences(user.id, preferencesToSend);
    setLoading(false);
    
    if (result.success) {
      setSuccess(true);
      setTimeout(() => navigate("/profile"), 2000);
    } else {
      setError(result.message);
    }
  };

  // Show message if user is not logged in
  if (!user) {
    return (
      <Container>
        <Typography>You need to be logged in to edit preferences.</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="md">
      {/* Page title */}
      <Typography variant="h4" gutterBottom>Update Preferences</Typography>
      
      {/* Error and success alerts */}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {success && <Alert severity="success" sx={{ mb: 2 }}>Preferences updated successfully!</Alert>}
      
      {/* Main form container */}
      <Paper elevation={3} sx={{ p: 3 }}>
        <form onSubmit={handleSubmit}>
          {/* Dietary Restrictions Section */}
          <Typography variant="h6" gutterBottom>Dietary Restrictions</Typography>
          <FormGroup>
            {DIETARY_OPTIONS.map(option => (
              <FormControlLabel
                key={option}
                control={
                  <Checkbox
                    checked={preferences.dietary_restrictions.includes(option)}
                    onChange={handleCheckboxChange("dietary_restrictions", option)}
                  />
                }
                label={option}
              />
            ))}
          </FormGroup>
          
          {/* Allergens Section */}
          <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>Allergens</Typography>
          <FormGroup>
            {COMMON_ALLERGENS.map(allergen => (
              <FormControlLabel
                key={allergen}
                control={
                  <Checkbox
                    checked={preferences.allergens.includes(allergen)}
                    onChange={handleCheckboxChange("allergens", allergen)}
                  />
                }
                label={allergen}
              />
            ))}
          </FormGroup>
          
          {/* Disliked Ingredients Section */}
          <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>Disliked Ingredients</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Enter ingredients you dislike, separated by commas
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={3}
            value={preferences.disliked_ingredients}
            onChange={handleDislikedChange}
            placeholder="e.g., mushrooms, cilantro, olives"
          />
          
          {/* Form action buttons */}
          <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              disabled={loading}
            >
              {loading ? "Saving..." : "Save Preferences"}
            </Button>
            <Button
              variant="outlined"
              onClick={() => navigate("/profile")}
            >
              Cancel
            </Button>
          </Box>
        </form>
      </Paper>
    </Container>
  );
};

export default UpdatePreferences;