import { Link } from "react-router-dom";
import { AppBar, Toolbar, Typography, Button, Box, Menu, MenuItem } from "@mui/material";
import { useContext, useState } from "react";
import AuthContext from "../context/AuthContext";

function Navbar() {
  // Get authentication state and methods from context
  const { isAuthenticated, logout, user } = useContext(AuthContext);
  // State for dropdown menu control
  const [anchorEl, setAnchorEl] = useState(null);
  const open = Boolean(anchorEl);

  // Handlers for dropdown menu open/close
  const handleMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  return (
    <AppBar position="static">
      <Toolbar>
        {/* Application title with flex grow to push other elements */}
        <Typography variant="h6" style={{ flexGrow: 1 }}>
          Smart Food Filter - Personalized Dietary System
        </Typography>
        
        {/* Main navigation buttons container */}
        <Box sx={{ display: 'flex', gap: 1 }}>
          {/* Core navigation links (available to all users) */}
          <Button color="inherit" component={Link} to="/">Home</Button>
          <Button color="inherit" component={Link} to="/browse">Browse</Button>
          <Button color="inherit" component={Link} to="/search">Search</Button>
          <Button color="inherit" component={Link} to="/scan-barcode">Scan Barcode</Button>
          
          {/* TF-IDF Recommender - Available to all users */}
          <Button color="inherit" component={Link} to="/find-similar">
            Find Similar Foods
          </Button>

          {/* Config Page - Available to all users */}
          <Button color="inherit" component={Link} to="/config">
            System Config
          </Button>

          {/* Authenticated user only navigation */}
          {isAuthenticated && (
            <>
              {/* Recommendations dropdown menu */}
              <Button 
                color="inherit" 
                onClick={handleMenuOpen}
                aria-controls="recommendations-menu"
                aria-haspopup="true"
              >
                My Recommendations
              </Button>
              <Menu
                id="recommendations-menu"
                anchorEl={anchorEl}
                open={open}
                onClose={handleMenuClose}
              >
                {/* Recommendation type menu items */}
                <MenuItem 
                  component={Link} 
                  to="/preferences-recommendations" 
                  onClick={handleMenuClose}
                >
                  Preferences Based Recommendations
                </MenuItem>
                <MenuItem 
                  component={Link} 
                  to="/contentBased-recommendations" 
                  onClick={handleMenuClose}
                >
                  Content-Based Filtering Recommendations
                </MenuItem>
                <MenuItem 
                  component={Link} 
                  to="/collaborative-recommendations" 
                  onClick={handleMenuClose}
                >
                  Collaborative Filtering Recommendations
                </MenuItem>
                <MenuItem 
                  component={Link} 
                  to="/popular-recommendations" 
                  onClick={handleMenuClose}
                >
                  Popularity-Based Recommendations
                </MenuItem>
                <MenuItem
                  component={Link}
                  to="/ml-recommendations"
                  onClick={handleMenuClose}
                >
                  Machine Learning Recommendations
                </MenuItem>
              </Menu>

              {/* Additional authenticated user links */}
              <Button color="inherit" component={Link} to="/check-food">
                Check Food Suitability
              </Button>
              <Button color="inherit" component={Link} to="/profile">
                Profile
              </Button>
            </>
          )}
        </Box>

        {/* Auth section (right-aligned) */}
        <Box sx={{ marginLeft: 'auto' }}>
          {isAuthenticated ? (
            <Button color="inherit" onClick={logout}>Logout</Button>
          ) : (
            <>
              <Button color="inherit" component={Link} to="/login">Login</Button>
              <Button color="inherit" component={Link} to="/register">Register</Button>
            </>
          )}
        </Box>
      </Toolbar>
    </AppBar>
  );
}

export default Navbar;