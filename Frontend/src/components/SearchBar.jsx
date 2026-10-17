import { useState } from 'react';
import { 
  TextField,
  InputAdornment,
  IconButton,
  Select,
  MenuItem,
  Box,
  Button
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

const SearchBar = ({ onSearch }) => {
  // State for search input and type selection
  const [searchTerm, setSearchTerm] = useState(''); // Current search text input
  const [searchType, setSearchType] = useState('product_name'); // Default search by product name


  // Handles form submission and initiates search
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!searchTerm.trim()) {
      return; // Skip empty searches
    }
    
    // Maps frontend search types to backend parameter names
    const paramMap = {
      product_name: 'name', 
      barcode: 'barcode',
      ingredients: 'ingredients',
      allergens: 'allergens'
    };
    
    // Convert to backend-compatible parameter
    const backendParam = paramMap[searchType];
    const params = { [backendParam]: searchTerm };
    onSearch(params);
  };

  return (
    // Main container with styling for the search bar
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        width: '100%',
        backgroundColor: 'background.paper',
        borderRadius: 2,
        boxShadow: '0px 4px 10px rgba(0,0,0,0.1)',
        p: 2,
      }}
    >
      {/* Search type dropdown selector */}
      <Select
        value={searchType}
        onChange={(e) => setSearchType(e.target.value)}
        sx={{
          minWidth: 150,
          bgcolor: 'white',
          borderRadius: 1,
        }}
      >
        <MenuItem value="product_name">Name</MenuItem>
        <MenuItem value="barcode">Barcode</MenuItem>
        <MenuItem value="ingredients">Ingredients</MenuItem>
        <MenuItem value="allergens">Allergens</MenuItem>
      </Select>
        
      {/* Main search input field with search icon */}
      <TextField
        fullWidth
        variant="outlined"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder={`Search by ${searchType}...`}
        sx={{
          bgcolor: 'white',
          borderRadius: 1,
        }}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton type="submit">
                <SearchIcon />
              </IconButton>
            </InputAdornment>
          ),
        }}
      />

      {/* Primary search button */}
      <Button
        type="submit"
        variant="contained"
        color="primary"
        sx={{
          minWidth: 100,
          height: '100%',
          textTransform: 'none',
          fontWeight: 'bold',
        }}
      >
        Search
      </Button>
    </Box>
  );
    
};

export default SearchBar;