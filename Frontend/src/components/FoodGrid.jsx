import { Alert, Box, Button, Card, CardContent, Grid, Skeleton, Typography } from '@mui/material';
import SearchOff from '@mui/icons-material/SearchOff';
import FoodCard from './FoodCard';

const COLUMNS = { xs: 12, sm: 6, md: 4, lg: 3 };

function LoadingCards({ count }) {
  return Array.from({ length: count }, (_, i) => (
    <Grid key={i} size={COLUMNS}>
      <Card>
        <Skeleton variant="rectangular" height={150} />
        <CardContent>
          <Skeleton width="80%" height={28} />
          <Skeleton width="50%" />
          <Skeleton width={120} height={32} sx={{ mt: 1 }} />
        </CardContent>
      </Card>
    </Grid>
  ));
}

export function EmptyState({ title, message, action }) {
  return (
    <Box sx={{ textAlign: 'center', py: 8, px: 2, color: 'text.secondary' }}>
      <SearchOff sx={{ fontSize: 48, opacity: 0.4 }} />
      <Typography variant="h6" color="text.primary" sx={{ mt: 1 }}>
        {title}
      </Typography>
      {message && <Typography sx={{ mt: 0.5, maxWidth: 520, mx: 'auto' }}>{message}</Typography>}
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Box>
  );
}

/**
 * Grid of FoodCards with loading, error and empty states.
 * metaFor(food) returns an optional chip label for each card.
 */
export default function FoodGrid({
  foods,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'No foods found',
  emptyMessage,
  emptyAction,
  metaFor,
  selectedId,
  onSelect,
  skeletons = 8,
}) {
  if (error) {
    return (
      <Alert
        severity="error"
        action={onRetry && <Button color="inherit" size="small" onClick={onRetry}>Retry</Button>}
      >
        {error}
      </Alert>
    );
  }

  if (!loading && foods.length === 0) {
    return <EmptyState title={emptyTitle} message={emptyMessage} action={emptyAction} />;
  }

  return (
    <Grid container spacing={3}>
      {loading ? (
        <LoadingCards count={skeletons} />
      ) : (
        foods.map((food) => {
          const id = food.product_id || food.food_id;
          return (
            <Grid key={id} size={COLUMNS}>
              <FoodCard
                food={food}
                meta={metaFor?.(food)}
                selectable={Boolean(onSelect)}
                selected={selectedId === id}
                onSelect={onSelect}
              />
            </Grid>
          );
        })
      )}
    </Grid>
  );
}
