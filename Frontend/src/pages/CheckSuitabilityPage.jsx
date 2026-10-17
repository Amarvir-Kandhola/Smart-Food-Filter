import { useState } from 'react';
import { Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material';
import FactCheck from '@mui/icons-material/FactCheck';
import FoodGrid, { EmptyState } from '../components/FoodGrid';
import PageHeader from '../components/PageHeader';
import SearchBar from '../components/SearchBar';
import SuitabilityResult from '../components/SuitabilityResult';
import { checkFoodSuitability } from '../api/foodApi';
import { useAuth } from '../context/contexts';
import useFoodSearch from '../hooks/useFoodSearch';

export default function CheckSuitabilityPage() {
  const { user } = useAuth();
  const { results, loading, error, searched, search } = useFoodSearch();
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState(null);

  const handleSearch = (params) => {
    setSelected(null);
    setResult(null);
    search(params);
  };

  const check = async (food) => {
    setSelected(food);
    setResult(null);
    setCheckError(null);
    setChecking(true);
    try {
      setResult(await checkFoodSuitability(food.product_id, user.id));
    } catch (err) {
      setCheckError(err.message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <>
      <PageHeader
        icon={<FactCheck />}
        title="Check a food"
        subtitle="Search for a product, then pick it to see whether it suits your dietary restrictions, allergens and disliked ingredients."
      />
      <SearchBar onSearch={handleSearch} loading={loading} />

      {selected && (
        <Paper variant="outlined" sx={{ p: 2, mb: 4, position: 'sticky', top: 76, zIndex: 2 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="overline" color="text.secondary">
                Selected product
              </Typography>
              <Typography variant="h6">{selected.product_name}</Typography>
            </Box>
            {checking && <CircularProgress size={28} />}
            {checkError && (
              <Button variant="contained" onClick={() => check(selected)}>
                Try again
              </Button>
            )}
          </Stack>
          {checkError && (
            <Typography color="error" sx={{ mt: 1 }}>
              {checkError}
            </Typography>
          )}
          {result && (
            <Box sx={{ mt: 2 }}>
              <SuitabilityResult result={result} />
            </Box>
          )}
        </Paper>
      )}

      {searched ? (
        <FoodGrid
          foods={results}
          loading={loading}
          error={error}
          onSelect={check}
          selectedId={selected?.product_id}
          emptyTitle="No matching products"
        />
      ) : (
        <EmptyState title="Search for a product to check" message="Select any result to run the check." />
      )}
    </>
  );
}
