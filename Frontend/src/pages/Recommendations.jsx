import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Box, Button, MenuItem, Paper, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import AutoAwesome from '@mui/icons-material/AutoAwesome';
import Refresh from '@mui/icons-material/Refresh';
import FoodGrid from '../components/FoodGrid';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/contexts';
import { RECOMMENDERS } from './recommenders';

const COUNTS = [4, 8, 12, 20, 40, 100];

function RecommendationsView({ recommender }) {
  const { user } = useAuth();
  const [count, setCount] = useState(recommender.defaultCount);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await recommender.fetch(user.id, count);
      setFoods(data.recommendations || []);
    } catch (err) {
      setError(err.message);
      setFoods([]);
    } finally {
      setLoading(false);
    }
  }, [recommender, user?.id, count]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ alignItems: { md: 'center' } }}>
          <Typography color="text.secondary" sx={{ flexGrow: 1 }}>
            {recommender.description}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
            <TextField
              select
              size="small"
              label="Show"
              value={count}
              onChange={(event) => setCount(Number(event.target.value))}
              sx={{ width: 100 }}
            >
              {COUNTS.map((value) => (
                <MenuItem key={value} value={value}>
                  {value}
                </MenuItem>
              ))}
            </TextField>
            <Button variant="outlined" startIcon={<Refresh />} onClick={load} disabled={loading}>
              Refresh
            </Button>
          </Stack>
        </Stack>
      </Paper>

      <FoodGrid
        foods={foods}
        loading={loading}
        error={error}
        onRetry={load}
        metaFor={recommender.metaFor}
        skeletons={Math.min(count, 8)}
        emptyTitle="No recommendations yet"
        emptyMessage={recommender.emptyMessage}
        emptyAction={
          <Button component={RouterLink} to="/browse" variant="contained">
            Browse foods
          </Button>
        }
      />
    </>
  );
}

export default function Recommendations() {
  const { pathname } = useLocation();
  const recommender = RECOMMENDERS.find((item) => item.path === pathname) || RECOMMENDERS[0];

  return (
    <>
      <PageHeader
        icon={<AutoAwesome />}
        title="Recommendations"
        subtitle="Five different recommenders, each filtered so nothing breaks your dietary preferences."
      />
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={recommender.path} variant="scrollable" scrollButtons="auto" allowScrollButtonsMobile>
          {RECOMMENDERS.map((item) => (
            <Tab key={item.path} value={item.path} label={item.label} component={RouterLink} to={item.path} />
          ))}
        </Tabs>
      </Box>
      {/* key resets the view (and its count) when switching tabs */}
      <RecommendationsView key={recommender.path} recommender={recommender} />
    </>
  );
}
