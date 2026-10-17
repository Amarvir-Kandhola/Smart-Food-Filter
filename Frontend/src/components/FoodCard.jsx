import { Box, Button, Card, CardActionArea, CardActions, CardContent, Chip, Stack, Typography } from '@mui/material';
import CheckCircle from '@mui/icons-material/CheckCircle';
import { Link as RouterLink } from 'react-router-dom';
import InteractionButtons from './InteractionButtons';
import NutriScoreBadge from './NutriScoreBadge';
import ProductImage from './ProductImage';

const clamp = (lines) => ({
  display: '-webkit-box',
  WebkitLineClamp: lines,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

/**
 * A product card used on every list of foods.
 * - meta: optional label such as "92% match" shown as a chip
 * - selectable/selected/onSelect: turns the card into a selectable option
 */
export default function FoodCard({ food, meta, selectable = false, selected = false, onSelect }) {
  const productId = food.product_id || food.food_id;
  const name = food.product_name || 'Unknown product';

  const body = (
    <>
      <ProductImage src={food.image_url} alt={name} />
      <CardContent sx={{ flexGrow: 1, pb: 1 }}>
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, lineHeight: 1.3, ...clamp(2) }}>
          {name}
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, minHeight: 20, ...clamp(1) }}>
          {food.brands || ' '}
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
          <NutriScoreBadge grade={food.nutriscore_grade} />
          {food.nova_group && <Chip size="small" variant="outlined" label={`NOVA ${food.nova_group}`} />}
          {meta && <Chip size="small" color="secondary" variant="outlined" label={meta} />}
        </Stack>
      </CardContent>
    </>
  );

  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        transition: 'box-shadow 0.2s, border-color 0.2s, transform 0.2s',
        borderColor: selected ? 'primary.main' : 'divider',
        boxShadow: selected ? (t) => `0 0 0 2px ${t.palette.primary.main}` : 'none',
        '&:hover': { boxShadow: '0 8px 24px rgba(31, 42, 31, 0.08)', transform: 'translateY(-2px)' },
      }}
    >
      {selected && (
        <CheckCircle color="primary" sx={{ position: 'absolute', top: 10, right: 10, zIndex: 1, bgcolor: '#fff', borderRadius: '50%' }} />
      )}
      {selectable ? (
        <CardActionArea
          onClick={() => onSelect?.(food)}
          aria-pressed={selected}
          sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}
        >
          {body}
        </CardActionArea>
      ) : (
        <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>{body}</Box>
      )}
      <CardActions sx={{ px: 2, pb: 2, pt: 0, justifyContent: 'space-between' }}>
        <Button component={RouterLink} to={`/food/${encodeURIComponent(productId)}`} size="small" variant="outlined">
          View details
        </Button>
        <InteractionButtons productId={productId} />
      </CardActions>
    </Card>
  );
}
