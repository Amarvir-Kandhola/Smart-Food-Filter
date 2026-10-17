import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { TextField, Button, Container, Typography, Box, Alert } from "@mui/material";
import axios from "axios";

// ConfirmPasswordReset component for password reset confirmation
const ConfirmPasswordReset = () => {
  // Navigation hook for redirecting
  const navigate = useNavigate();

  // State for form inputs and UI
  const [token, setToken] = useState(""); // Stores the reset token
  const [newPassword, setNewPassword] = useState(""); // Stores the new password
  const [error, setError] = useState(null); // Stores error messages
  const [success, setSuccess] = useState(false); // Tracks successful password reset
  const [loading, setLoading] = useState(false); // Tracks loading state during submission

  // Form submission handler  
  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent default form submission
    setLoading(true); // Set loading state
    setError(null); // Clear previous errors

    try {
      // Make POST request to password reset confirmation endpoint
      await axios.post(
        "http://localhost:8000/api/v1/auth/reset-password/confirm/",
        { token, new_password: newPassword }
      );
      
      // On success:
      setSuccess(true); // Set success state
      // Redirect to login after a short delay
      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (error) {
      // On error, display server error message or default message
      setError(error.response?.data?.detail || "Failed to reset password");
    } finally {
      setLoading(false); // Reset loading state
    }
  };

  return (
    // Main container with max width
    <Container maxWidth="sm">
      <Box sx={{ mt: 4 }}>
        {/* Page title */}
        <Typography variant="h4" gutterBottom>Set New Password</Typography>
        {/* Page description */}
        <Typography sx={{ mb: 2 }}>Enter your reset token and new password</Typography>
        
        {/* Success message display */}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Password reset successfully! Redirecting to login...
          </Alert>
        )}
        
        {/* Error message display */}
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        
        {/* Password reset form */}
        <form onSubmit={handleSubmit}>
          {/* Token input field */}
          <TextField
            label="Reset Token"
            fullWidth
            margin="normal"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            required
          />

          {/* New password input field */}
          <TextField
            label="New Password"
            type="password"
            fullWidth
            margin="normal"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />

          {/* Submit button with loading state */}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            sx={{ mt: 2 }}
            disabled={loading}
          >
            {loading ? "Resetting..." : "Reset Password"}
          </Button>
        </form>
      </Box>
    </Container>
  );
};

export default ConfirmPasswordReset;