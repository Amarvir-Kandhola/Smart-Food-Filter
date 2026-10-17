import { useContext, useState, useEffect } from "react";
import { 
  Typography, 
  Button, 
  Container,
  Box,
  Card,
  CardContent,
  CardHeader,
  Divider,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Grid,
  List,
  ListItem,
  ListItemText,
  Skeleton
} from "@mui/material";
import AuthContext from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

const Profile = () => {
  // Get user data and methods from authentication context
  const { user, logout, fetchUserPreferences, deleteUser } = useContext(AuthContext);

  // State management
  const [preferences, setPreferences] = useState(null); // Stores user preferences
  const [loading, setLoading] = useState(false); // Tracks loading state
  const [error, setError] = useState(null); // Stores error messages
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false); // Controls delete confirmation dialog
  const navigate = useNavigate(); // Navigation hook

  // Effect hook to load user preferences when component mounts
  useEffect(() => {
    if (user?.id) {
      const loadPreferences = async () => {
        setLoading(true);
        const result = await fetchUserPreferences(user.id);
        setLoading(false);
        if (result.success) {
          setPreferences(result.data.preferences);
        } else {
          setError(result.message);
        }
      };
      loadPreferences();
    }
  }, [user, fetchUserPreferences]);

  // Handler for account deletion
  const handleDeleteAccount = async () => {
    setLoading(true);
    const result = await deleteUser(user.id);
    setLoading(false);
    if (result.success) {
      navigate("/");
    } else {
      setError(result.message);
    }
  };

  // Show login prompt if user is not authenticated
  if (!user) {
    return (
      <Container maxWidth="sm" sx={{ mt: 6 }}>
        <Alert severity="warning" sx={{ mb: 2 }}>You are not logged in.</Alert>
        <Button variant="contained" color="primary" onClick={() => navigate("/login")}>
          Go to Login
        </Button>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4 }}>
      {/* Page header */}
      <Typography variant="h4" gutterBottom>My Dashboard</Typography>
      <Typography variant="subtitle1" color="text.secondary" sx={{ mb: 3 }}>
        Manage your account and dietary preferences.
      </Typography>

      {/* Error display */}
      {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}

      {/* Main content grid */}
      <Grid container spacing={2}>
        {/* User Details Card */}
        <Grid item xs={12} md={4}>
          <Card elevation={3} sx={{ backgroundColor: '#33ccff' }}>
            <CardHeader
                title="User Info"
                titleTypographyProps={{ 
                    align: 'center',
                    sx: {fontWeight: 'bold',}
                }}
            />
            <CardContent>
              <Typography variant="body1"><strong>ID:</strong> {user.id}</Typography>
              <Typography variant="body1"><strong>Username:</strong> {user.username}</Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Preferences Card */}
        <Grid item xs={12} md={8}>
          <Card elevation={3} sx={{ backgroundColor: '#99ffcc' }}>
            <CardHeader
              title="Dietary Preferences"
              titleTypographyProps={{ 
                sx: {fontWeight: 'bold',}
              }}
              action={
                <Button 
                  variant="outlined" 
                  size="small" 
                  sx={{
                    backgroundColor:"#ffff00",
                    color: "#000000", 
                    borderColor: "#000000", 
                    "&:hover": {
                      backgroundColor: "rgba(0, 121, 107, 0.08)", // 8% dark teal tint
                      borderColor: "#00695c", // Slightly darker outline
                    },
                    "&:active": {
                      backgroundColor: "rgba(0, 121, 107, 0.12)", // Deeper tint on click
                    },
                  }}
                  onClick={() => navigate("/profile/preferences")}
                >
                  Edit Preferences
                </Button>
              }
            />
            <CardContent>
              {/* Loading state */}
              {loading ? (
                <Skeleton variant="rectangular" height={100} />
              ) : preferences ? (
                <>
                  <Grid container spacing={2}>
                    {/* Dietary Restrictions */}
                    <Grid item xs={12} sm={4}>
                      <Typography
                       variant="subtitle2"
                       gutterBottom
                       sx={{textDecoration: 'underline'}}
                       >
                        Dietary Restrictions</Typography>
                      <List dense>
                        {preferences.dietary_restrictions?.length > 0 ? (
                          preferences.dietary_restrictions.map((item, index) => (
                            <ListItem key={index}><ListItemText primary={item} /></ListItem>
                          ))
                        ) : (
                          <ListItem><ListItemText primary="None" /></ListItem>
                        )}
                      </List>
                    </Grid>
                    
                    {/* Allergens */}
                    <Grid item xs={12} sm={4}>
                      <Typography
                       variant="subtitle2"
                      gutterBottom
                      sx={{textDecoration: 'underline'}}
                      >
                        Allergens</Typography>
                      <List dense>
                        {preferences.allergens?.length > 0 ? (
                          preferences.allergens.map((item, index) => (
                            <ListItem key={index}><ListItemText primary={item} /></ListItem>
                          ))
                        ) : (
                          <ListItem><ListItemText primary="None" /></ListItem>
                        )}
                      </List>
                    </Grid>
                    
                    {/* Disliked Ingredients */}
                    <Grid item xs={12} sm={4}>
                      <Typography 
                       variant="subtitle2" 
                       gutterBottom
                       sx={{textDecoration: 'underline'}}
                       >
                        Disliked Ingredients</Typography>
                      <List dense>
                        {preferences.disliked_ingredients?.length > 0 ? (
                          preferences.disliked_ingredients.map((item, index) => (
                            <ListItem key={index}><ListItemText primary={item} /></ListItem>
                          ))
                        ) : (
                          <ListItem><ListItemText primary="None" /></ListItem>
                        )}
                      </List>
                    </Grid>
                  </Grid>
                </>
              ) : (
                <Typography>No preferences found.</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Action Buttons Card */}
        <Grid item xs={12}>
          <Card elevation={3} sx={{ backgroundColor: '#ff3366 ' }}>
          <CardHeader 
            title="Actions"
            titleTypographyProps={{ 
                align: 'center',           
                sx: { 
                  color: '#000000',
                  fontWeight: 'bold',
                  fontSize: '2.2rem',
                }   
            }}
            />
            <CardContent>
              <Box display="flex" gap={2} flexWrap="wrap">
                {/* Logout Button */}
                <Button 
                  variant="contained" 
                  color="secondary" 
                  onClick={async () => {
                    await logout();
                    navigate("/login");
                  }}
                >
                  Logout
                </Button>

                {/* View Interactions Button */}
                <Button 
                  variant="contained" // Solid fill
                  sx={{
                    backgroundColor: "#4285F4", // Google-style blue (accessible)
                    color: "#ffffff", // White text for contrast
                    border: "1px solid #4285F4", // Match border to fill
                    "&:hover": {
                      backgroundColor: "#3367D6", // Darker blue on hover
                      borderColor: "#3367D6",
                    },
                    "&:active": {
                      backgroundColor: "#2A56C6", // Even darker when pressed
                    },
                  }} 
                  onClick={() => navigate("/profile/interactions")}
                >
                  View All Interactions
                </Button>

                {/* Delete Account Button */}
                <Button 
                  variant="contained" // Filled by default
                  sx={{
                    backgroundColor: "#000000", // Black fill
                    color: "#ffffff", // White text
                    "&:hover": {
                      backgroundColor: "#333333", // Dark gray on hover
                      borderColor: "#333333", // Match hover background
                      color: "#ffffff", // Keep text white
                    },
                    "&:active": {
                      backgroundColor: "#000000", // Return to black when clicked
                    },
                  }} 
                  onClick={() => setDeleteConfirmOpen(true)}
                >
                  Delete Account
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Delete account confirmation dialog */}
      <Dialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
      >
        <DialogTitle>Delete Account?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to permanently delete your account? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
          <Button 
            onClick={handleDeleteAccount} 
            color="error"
            disabled={loading}
          >
            {loading ? "Deleting..." : "Delete Account"}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Profile;
