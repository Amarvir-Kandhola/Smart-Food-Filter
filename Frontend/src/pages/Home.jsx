import { useContext, useState, useEffect } from "react";
import { Button, Typography, Box, CircularProgress } from "@mui/material";
import AuthContext from "../context/AuthContext";
import { Link } from "react-router-dom";
import foodImage from "../assets/images/Foods.jpg"; 

const Home = () => {
    // Get authentication context values
    const { user, logout, isAuthenticated } = useContext(AuthContext);
    // Loading state to ensure auth context is initialized
    const [loading, setLoading] = useState(true);

    // Effect hook to handle initial loading state
    useEffect(() => {
        // Small delay to ensure auth context is initialized
        const timer = setTimeout(() => setLoading(false), 200);
        // Cleanup function to clear timeout
        return () => clearTimeout(timer);
    }, []);

    // Loading state UI
    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        // Main container with flex layout
        <Box sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            minHeight: '60vh', // Minimum height of 60% viewport height
            gap: 0.25, // Consistent spacing between child elements
            p: 3    // Padding around container
        }}>
            {/* Page title */}
            <Typography variant="h4">Welcome to Smart Food Filter</Typography>
            {/* Page subtitle */}
            <Typography>Find the best food products for your dietary needs!</Typography>
            
            {/* Conditional rendering based on authentication status */}
            {isAuthenticated ? (
                // Show logout button if authenticated
                <Button 
                    variant="contained" 
                    color="error" 
                    onClick={logout} 
                    sx={{ mt: 2 }}
                >
                    Logout
                </Button>
            ) : (
                // Show login/register buttons if not authenticated
                <Box sx={{ mt: 2 }}>
                    {/* Login button */}
                    <Button 
                        variant="contained" 
                        color="primary" 
                        component={Link} 
                        to="/login"
                        sx={{ mr: 2 }}
                    >
                        Login
                    </Button>
                    {/* Register button with custom styling */}
                    <Button
                        component={Link}
                        to="/register"
                        sx={{
                            backgroundColor: '#ffffff', // White fill for the button
                            border: '2px solid #2e7d32', // Deep green border
                            color: '#2e7d32',             // Green text to match the border
                            borderRadius: '8px',          // Consistent sharp edges
                            padding: '6px 16px',
                            fontWeight: 'bold',
                            textTransform: 'none',
                            '&:hover': {
                            backgroundColor: '#e8f5e9', // Light green fill on hover
                            borderColor: '#27632a',     // Darker green on hover
                            },
                        }}
                        >
                        Register
                    </Button>
                </Box>
            )}
            
            {/* Food image with responsive styling */}
            <Box 
                component="img"
                src={foodImage}
                alt="Healthy food selection"
                sx={{
                    maxWidth: '100%',
                    height: 'auto',
                    maxHeight: 450,
                    borderRadius: 2,
                    boxShadow: 3,
                    mt: 4 
                }}
            />
        </Box>
    );
};

export default Home;