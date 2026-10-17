import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import TravelExplore from '@mui/icons-material/TravelExplore';
import FoodGrid, { EmptyState } from '../components/FoodGrid';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import useFoodSearch from '../hooks/useFoodSearch';

const COUNTS = [5, 10, 20, 40];

// Pick a product, then see the products most similar to it (TF-IDF)
export default function FoodSearch() {
  const navigate = useNavigate();
  const { results, loading, error, searched, search } = useFoodSearch();
  const [selected, setSelected] = useState(null);
  const [count, setCount] = useState(10);

  const handleSearch = (params) => {
    setSelected(null);
    search(params);
  };

  return (
    <>
      <PageHeader
        icon={<TravelExplore />}
        title="Find similar foods"
        subtitle="Search for a product you like and pick it. We'll find products with similar names, ingredients and categories."
      />
      <SearchBar onSearch={handleSearch} loading={loading} />

      {selected && (
        <Paper variant="outlined" sx={{ p: 2, mb: 4, position: 'sticky', top: 76, zIndex: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
            <Typography sx={{ flexGrow: 1 }}>
              Similar to <strong>{selected.product_name}</strong>
            </Typography>
            <TextField select size="small" label="How many" value={count} onChange={(e) => setCount(Number(e.target.value))} sx={{ width: 120 }}>
              {COUNTS.map((value) => (
                <MenuItem key={value} value={value}>
                  {value}
                </MenuItem>
              ))}
            </TextField>
            <Button
              variant="contained"
              onClick={() => navigate(`/similar-foods/${encodeURIComponent(selected.product_id)}?num=${count}`)}
            >
              Find similar foods
            </Button>
          </Stack>
        </Paper>
      )}

      {searched ? (
        <FoodGrid
          foods={results}
          loading={loading}
          error={error}
          onSelect={setSelected}
          selectedId={selected?.product_id}
          emptyTitle="No matching products"
        />
      ) : (
        <EmptyState title="Search for a starting product" message="Then select it to find similar foods." />
      )}
    </>
  );
}
