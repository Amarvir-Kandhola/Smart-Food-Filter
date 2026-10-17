import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import Storefront from '@mui/icons-material/Storefront';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import FoodGrid from '../components/FoodGrid';
import PageHeader from '../components/PageHeader';
import { browseFoods } from '../api/foodApi';

const PAGE_SIZES = [12, 24, 48, 96];

export default function BrowseFoods() {
  // Page and size live in the URL so Back returns to the same page
  const [searchParams, setSearchParams] = useSearchParams();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSize = PAGE_SIZES.includes(Number(searchParams.get('size'))) ? Number(searchParams.get('size')) : 12;

  const [foods, setFoods] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await browseFoods(pageSize, (page - 1) * pageSize);
      setFoods(data.products);
      setHasMore(data.has_more);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const goTo = (nextPage, nextSize = pageSize) => {
    setSearchParams({ page: String(nextPage), size: String(nextSize) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pager = (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
      <Button variant="outlined" startIcon={<ChevronLeft />} onClick={() => goTo(page - 1)} disabled={page === 1 || loading}>
        Previous
      </Button>
      <Typography sx={{ px: 1, minWidth: 64, textAlign: 'center' }} color="text.secondary">
        Page {page}
      </Typography>
      <Button variant="outlined" endIcon={<ChevronRight />} onClick={() => goTo(page + 1)} disabled={!hasMore || loading}>
        Next
      </Button>
    </Stack>
  );

  return (
    <>
      <PageHeader
        icon={<Storefront />}
        title="Browse foods"
        subtitle="Explore the product database page by page."
        actions={
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <TextField
              select
              size="small"
              label="Per page"
              value={pageSize}
              onChange={(event) => goTo(1, Number(event.target.value))}
              sx={{ width: 110 }}
            >
              {PAGE_SIZES.map((size) => (
                <MenuItem key={size} value={size}>
                  {size}
                </MenuItem>
              ))}
            </TextField>
            {pager}
          </Stack>
        }
      />
      <FoodGrid foods={foods} loading={loading} error={error} onRetry={load} skeletons={pageSize > 12 ? 12 : pageSize} />
      {!loading && !error && foods.length > 0 && <Stack sx={{ mt: 4, alignItems: 'center' }}>{pager}</Stack>}
    </>
  );
}
