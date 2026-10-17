import { useState } from 'react';
import { Button, InputAdornment, MenuItem, Paper, Stack, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

const SEARCH_TYPES = [
  { value: 'name', label: 'Name', placeholder: 'e.g. peanut butter' },
  { value: 'barcode', label: 'Barcode', placeholder: 'e.g. 3017620422003' },
  { value: 'ingredients', label: 'Ingredients', placeholder: 'e.g. oats, honey' },
  { value: 'allergens', label: 'Allergens', placeholder: 'e.g. milk, peanuts' },
];

// Calls onSearch({ name | barcode | ingredients | allergens: text })
export default function SearchBar({ onSearch, loading = false, initialType = 'name', initialTerm = '' }) {
  const [term, setTerm] = useState(initialTerm);
  const [type, setType] = useState(initialType);
  const current = SEARCH_TYPES.find((option) => option.value === type);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (term.trim()) onSearch({ [type]: term.trim() });
  };

  return (
    <Paper variant="outlined" component="form" onSubmit={handleSubmit} sx={{ p: 1.5, mb: 4 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
        <TextField
          select
          label="Search by"
          value={type}
          onChange={(event) => setType(event.target.value)}
          sx={{ minWidth: { sm: 160 } }}
          size="medium"
        >
          {SEARCH_TYPES.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          fullWidth
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder={current.placeholder}
          label={`Product ${current.label.toLowerCase()}`}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              ),
            },
          }}
        />
        <Button type="submit" variant="contained" size="large" disabled={loading || !term.trim()} sx={{ minWidth: 120 }}>
          {loading ? 'Searching…' : 'Search'}
        </Button>
      </Stack>
    </Paper>
  );
}
