import { useState, useContext } from "react";
import { Box, Button, Typography, CircularProgress, Alert, Paper } from "@mui/material";
import AuthContext from "../context/AuthContext";
import { refreshCache, trainSVDmodel, healthCheck } from "../api/configApi";

// Configuration page component
function ConfigPage() {
  // Get authentication status from context
  const { isAuthenticated } = useContext(AuthContext);

  // State for tracking loading status of different operations
  const [loading, setLoading] = useState({
    health: false,
    refresh: false,
    train: false
  });

  // State for storing results of different operations
  const [results, setResults] = useState({
    health: null,
    refresh: null,
    train: null
  });

  // Handler for health check operation
  const handleHealthCheck = async () => {
    setLoading(prev => ({ ...prev, health: true }));
    try {
      // Call health check API
      const result = await healthCheck();
      // Store successful result
      setResults(prev => ({ ...prev, health: { success: true, message: result } }));
    } catch (error) {
      // Store error result
      setResults(prev => ({ 
        ...prev, 
        health: { 
          success: false, 
          message: error.toString()
        } 
      }));
    } finally {
      // Reset loading state
      setLoading(prev => ({ ...prev, health: false }));
    }
  };

  // Handler for model training operation
  const handleTrainModel = async () => {
    setLoading(prev => ({ ...prev, train: true }));
    try {
      // Call model training API
      const result = await trainSVDmodel();
      // Store successful result
      setResults(prev => ({ ...prev, train: { success: true, message: result } }));
    } catch (error) {
      // Store error result
      setResults(prev => ({ 
        ...prev, 
        train: { 
          success: false, 
          message: error.toString()
        } 
      }));
    } finally {
      // Reset loading state
      setLoading(prev => ({ ...prev, train: false }));
    }
  };

  return (
    // Main container with padding and max width
    <Box sx={{ p: 3, maxWidth: 800, margin: '0 auto' }}>
      {/* Page title */}
      <Typography variant="h4" gutterBottom>
        System Configuration
      </Typography>
      
      {/* Health check section */}
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Health Check
        </Typography>
        {/* Health check button with loading state */}
        <Button
          variant="contained"
          onClick={handleHealthCheck}
          disabled={loading.health}
          startIcon={loading.health ? <CircularProgress size={20} /> : null}
          sx={{ mb: 2 }}
        >
          Run Health Check
        </Button>
        {/* Display health check results */}
        {results.health && (
          <Alert severity={results.health.success ? "success" : "error"}>
            {String(results.health.message)}
          </Alert>
        )}
      </Paper>

      {/* Protected sections (only visible when authenticated) */}
      {isAuthenticated && (
        <>
          {/* Model training section */}
          <Paper elevation={3} sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Model Training
            </Typography>
            {/* Training button with loading state */}
            <Button
              variant="contained"
              color="secondary"
              onClick={handleTrainModel}
              disabled={loading.train}
              startIcon={loading.train ? <CircularProgress size={20} /> : null}
              sx={{ mb: 2 }}
            >
              Train SVD Model
            </Button>
            {/* Display training results */}
            {results.train && (
              <Alert severity={results.train.success ? "success" : "error"}>
                {String(results.train.message)}
              </Alert>
            )}
          </Paper>
        </>
      )}
    </Box>
  );
}

export default ConfigPage;

/*
I had the below above in the return, however I had to remove it because the refreshing cache would take too long

const handleRefreshCache = async () => {
    setLoading(prev => ({ ...prev, refresh: true }));
    try {
      const result = await refreshCache();
      setResults(prev => ({ ...prev, refresh: { success: true, message: result } }));
    } catch (error) {
      setResults(prev => ({ 
        ...prev, 
        refresh: { 
          success: false, 
          message: error.toString()
        } 
      }));
    } finally {
      setLoading(prev => ({ ...prev, refresh: false }));
    }
  };


{isAuthenticated && (
    <>
    
      <Paper elevation={3} sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Cache Management
        </Typography>
        <Button 
          variant="contained"
          color="secondary"
          onClick={handleRefreshCache}
          disabled={loading.refresh}
          startIcon={loading.refresh ? <CircularProgress size={20} /> : null}
          sx={{ mb: 2 }}
        >
          Refresh Cache
        </Button>
        {results.refresh && (
          <Alert severity={results.refresh.success ? "success" : "error"}>
            {String(results.refresh.message)}
          </Alert>
        )}
      </Paper>
    </>
   )}
  </Box>
  );
}
*/