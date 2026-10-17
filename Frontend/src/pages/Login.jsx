import { useState, useContext } from "react";
import { Button, TextField, Typography, Box, Link, Paper } from "@mui/material";
import AuthContext from "../context/AuthContext";
import { useNavigate, Link as RouterLink } from "react-router-dom";

const Login = () => {
  // Get login function from authentication context
  const { login } = useContext(AuthContext);

  // Form state management
  const [username, setUsername] = useState(""); // Stores username input
  const [password, setPassword] = useState(""); // Stores password input
  const [error, setError] = useState(null); // Stores error messages
  const [loading, setLoading] = useState(false); // Tracks loading state
  const navigate = useNavigate(); // Navigation hook

  // Form submission handler
  const handleLogin = async (e) => {
    e.preventDefault(); // Prevent default form submission
    setError(null); // Clear previous errors
    setLoading(true); // Set loading state

    // Call login function with credentials
    const result = await login(username, password);
    setLoading(false); // Reset loading state

    // Handle login result
    if (result.success) {
      navigate("/profile"); // Redirect on success
    } else {
      setError(result.message); // Show error message
    }
  };

  return (
    // Main container with max width and centered alignment
    <Box sx={{ maxWidth: 450, mx: "auto", mt: 6 }}>
      {/* Paper component for card-like appearance */}
      <Paper elevation={4} sx={{ p: 4, backgroundColor: 'background.paper', borderRadius: 3 }}>
        {/* Page title */}
        <Typography variant="h4" align="center" gutterBottom>
          Login
        </Typography>

        {/* Login form */}
        <form onSubmit={handleLogin}>
          {/* Username input field */}
          <TextField
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            fullWidth
            margin="normal"
            required
          />

          {/* Password input field */}
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            fullWidth
            margin="normal"
            required
          />

          {/* Error message display */}
          {error && (
            <Typography color="error" sx={{ mt: 2 }}>
              {error}
            </Typography>
          )}

          {/* Login button with loading state */}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            sx={{ mt: 3 }}
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </Button>

          {/* Registration and password reset links */}
          <Box sx={{ mt: 3, textAlign: "center" }}>
            <Link component={RouterLink} to="/register" underline="hover">
              Don't have an account? Register
            </Link>
            <Box sx={{ mt: 1 }}>
              <Link component={RouterLink} to="/reset-password" underline="hover">
                Forgot password?
              </Link>
            </Box>
          </Box>
        </form>
      </Paper>
    </Box>
  );
};

export default Login;
