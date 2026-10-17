import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { TextField, Button, Container, Typography, Box, Paper, Link } from "@mui/material";
import AuthContext from "../context/AuthContext";
import { Link as RouterLink } from "react-router-dom";

const Register = () => {
  // Initialize navigation and authentication context
  const navigate = useNavigate();
  const { register } = useContext(AuthContext);

  // Form state management
  const [username, setUsername] = useState(""); // Stores username input
  const [password, setPassword] = useState(""); // Stores password input
  const [error, setError] = useState(null); // Stores error messages
  const [loading, setLoading] = useState(false); // Tracks loading state

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent default form submission
    setLoading(true); // Set loading state
    setError(null); // Clear previous errors

    // Call register function from auth context
    const result = await register(username, password);
    setLoading(false); // Reset loading state

    // Handle registration result
    if (result.success) {
      navigate("/profile"); // Redirect to profile on success
    } else {
      setError(result.message || "Registration failed"); // Show error message
    }
  };

  return (
    // Main container with max width
    <Container maxWidth="sm">
      {/* Outer box with top margin */}
      <Box sx={{ mt: 6 }}>
        {/* Paper component for card-like appearance */}
        <Paper elevation={4} sx={{ p: 4, backgroundColor: 'background.paper', borderRadius: 3 }}>
          {/* Registration form title */}
          <Typography variant="h4" align="center" gutterBottom>
            Register
          </Typography>

          {/* Registration form */}
          <form onSubmit={handleSubmit}>
            {/* Username input field */}
            <TextField
              label="Username"
              fullWidth
              margin="normal"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            {/* Password input field */}
            <TextField
              label="Password"
              type="password"
              fullWidth
              margin="normal"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {/* Error message display */}
            {error && (
              <Typography color="error" sx={{ mt: 2 }}>
                {error}
              </Typography>
            )}

            {/* Registration button with loading state */}
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              sx={{ mt: 3 }}
              disabled={loading}
            >
              {loading ? "Registering..." : "Register"}
            </Button>

            {/* Link to login page for existing users */}
            <Box sx={{ mt: 3, textAlign: 'center' }}>
              <Link component={RouterLink} to="/login" underline="hover">
                Already have an account? Login
              </Link>
            </Box>
          </form>
        </Paper>
      </Box>
    </Container>
  );
};

export default Register;
