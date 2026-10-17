import { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { TextField, Button, Container, Typography, Box, Alert } from "@mui/material";
import AuthContext from "../context/AuthContext"; 

const RequestPasswordReset = () => {
  // Initialize navigation
  const navigate = useNavigate();

  // Get the requestPasswordReset function from the AuthContext
  const { requestPasswordReset } = useContext(AuthContext);

  // Form state management
  const [username, setUsername] = useState(""); // Stores username input
  const [error, setError] = useState(null); // Stores error messages
  const [success, setSuccess] = useState(false); // Tracks success state
  const [loading, setLoading] = useState(false); // Tracks loading state
  const [resetToken, setResetToken] = useState(null); // Store the reset token

  // Form submission handler
  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent default form submission
    setLoading(true); // Set loading state
    setError(null); // Clear previous errors
    setResetToken(null); // Reset the token state

    try {
      console.log("Requesting password reset for:", username);
      const result = await requestPasswordReset(username);
      console.log("Password reset result:", result);
      
      if (result.success) {
        // On success:
        setSuccess(true);
        
        // Store the reset token to display it on the page (for development purposes only)
        if (result.token) {
          setResetToken(result.token);
          console.log("Reset token received:", result.token);
        } else {
          console.warn("No reset token found in the response");
        }
        
        // Redirect to confirmation page after a short delay
        setTimeout(() => {
          navigate("/reset-password/confirm");
        }, 3000);
      } else {
        // Handle error from the service
        setError(result.message || "Failed to reset password");
      }
    } catch (error) {
      // Handle unexpected errors
      console.error("Unexpected error during password reset:", error);
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false); // Reset loading state
    }
  };

  return (
    // Main container with max width
    <Container maxWidth="sm">
      {/* Outer box with top margin */}
      <Box sx={{ mt: 4 }}>
        {/* Page title */}
        <Typography variant="h4" gutterBottom>Reset Password</Typography>
        {/* Page description */}
        <Typography sx={{ mb: 2 }}>Enter your username to receive a password reset link</Typography>
        
        {/* Success message display */}
        {success && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Reset token generated successfully.
            {resetToken && (
              <Typography variant="body2" sx={{ mt: 1, wordBreak: "break-all" }}>
                <strong>Token:</strong> {resetToken}
              </Typography>
            )}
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
          {/* Username input field */}
          <TextField
            label="Username"
            fullWidth
            margin="normal"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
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
            {loading ? "Sending..." : "Request Reset"}
          </Button>
        </form>
      </Box>
    </Container>
  );
};

export default RequestPasswordReset;