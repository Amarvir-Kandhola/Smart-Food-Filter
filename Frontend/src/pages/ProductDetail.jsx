import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableRow,
  Typography,
} from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import FactCheck from '@mui/icons-material/FactCheck';
import TravelExplore from '@mui/icons-material/TravelExplore';
import InteractionButtons from '../components/InteractionButtons';
import NutriScoreBadge from '../components/NutriScoreBadge';
import ProductImage from '../components/ProductImage';
import SuitabilityResult from '../components/SuitabilityResult';
import { checkFoodSuitability, getFoodById } from '../api/foodApi';
import { useAuth, useInteractions } from '../context/contexts';

const NUTRIENTS = [
  ['energy-kcal_100g', 'Energy', 'kcal'],
  ['fat_100g', 'Fat', 'g'],
  ['saturated-fat_100g', 'of which saturates', 'g'],
  ['carbohydrates_100g', 'Carbohydrate', 'g'],
  ['sugars_100g', 'of which sugars', 'g'],
  ['fiber_100g', 'Fibre', 'g'],
  ['proteins_100g', 'Protein', 'g'],
  ['salt_100g', 'Salt', 'g'],
  ['sodium_100g', 'Sodium', 'g'],
  ['cholesterol_100g', 'Cholesterol', 'g'],
];

const tagLabel = (tag) => tag.replace(/^[a-z]{2}:/, '').replace(/-/g, ' ');

function formatNumber(value) {
  const number = Number(value);
  if (Number.isNaN(number)) return String(value);
  return number >= 10 ? number.toFixed(0) : number.toFixed(number >= 1 ? 1 : 2);
}

function TagList({ title, tags, color = 'default', variant = 'outlined' }) {
  if (!tags?.length) return null;
  return (
    <Box sx={{ mb: 3 }}>
      <Typography variant="overline" color="text.secondary">
        {title}
      </Typography>
      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
        {tags.map((tag) => (
          <Chip key={tag} label={tagLabel(tag)} color={color} variant={variant} size="small" />
        ))}
      </Stack>
    </Box>
  );
}

function NutritionTable({ nutriments }) {
  const rows = NUTRIENTS.filter(([key]) => nutriments[key] !== undefined && nutriments[key] !== null);
  if (!rows.length) return null;
  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Typography variant="subtitle1" sx={{ px: 2, pt: 2, fontWeight: 700 }}>
        Nutrition per 100 g
      </Typography>
      <Table size="small">
        <TableBody>
          {rows.map(([key, label, unit]) => (
            <TableRow key={key} sx={{ '&:last-child td': { border: 0 } }}>
              <TableCell sx={{ pl: label.startsWith('of which') ? 4 : 2, color: label.startsWith('of which') ? 'text.secondary' : 'text.primary' }}>
                {label}
              </TableCell>
              <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatNumber(nutriments[key])} {unit}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}

function SuitabilityPanel({ productId }) {
  const { user, isAuthenticated } = useAuth();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isAuthenticated) {
    return (
      <Alert severity="info" action={<Button component={RouterLink} to="/login" color="inherit" size="small">Log in</Button>}>
        Log in to check this product against your dietary preferences.
      </Alert>
    );
  }

  const check = async () => {
    setLoading(true);
    setError(null);
    try {
      setResult(await checkFoodSuitability(productId, user.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) return <SuitabilityResult result={result} />;
  return (
    <Stack spacing={1}>
      {error && <Alert severity="error">{error}</Alert>}
      <Button
        variant="contained"
        startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <FactCheck />}
        onClick={check}
        disabled={loading}
        sx={{ alignSelf: 'flex-start' }}
      >
        Is this suitable for me?
      </Button>
    </Stack>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { recordView } = useInteractions();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setProduct(null);
    setError(null);
    getFoodById(id)
      .then((data) => !cancelled && setProduct(data))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Logged once per product; the backend keeps a single "viewed" record per product
  useEffect(() => {
    if (isAuthenticated && product?.product_id) recordView(product.product_id);
  }, [isAuthenticated, product?.product_id, recordView]);

  const back = (
    <Button startIcon={<ArrowBack />} onClick={() => navigate(-1)} sx={{ mb: 2, ml: -1 }}>
      Back
    </Button>
  );

  if (error) {
    return (
      <>
        {back}
        <Alert severity="error">{error}</Alert>
      </>
    );
  }

  if (!product) {
    return (
      <>
        {back}
        <Grid container spacing={4}>
          <Grid size={{ xs: 12, md: 4 }}>
            <Skeleton variant="rounded" height={320} />
          </Grid>
          <Grid size={{ xs: 12, md: 8 }}>
            <Skeleton width="60%" height={48} />
            <Skeleton width="30%" />
            <Skeleton variant="rounded" height={160} sx={{ mt: 3 }} />
          </Grid>
        </Grid>
      </>
    );
  }

  return (
    <>
      {back}
      <Grid container spacing={4}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Paper variant="outlined" sx={{ overflow: 'hidden', mb: 3 }}>
            <ProductImage src={product.image_url} alt={product.product_name} height={320} />
          </Paper>
          <NutritionTable nutriments={product.nutriments} />
        </Grid>

        <Grid size={{ xs: 12, md: 8 }}>
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Box>
              <Typography variant="h4" component="h1">
                {product.product_name}
              </Typography>
              <Typography variant="subtitle1" color="text.secondary" sx={{ mt: 0.5 }}>
                {product.brands || 'Unknown brand'} · Barcode {product.product_id}
                {product.serving_size && ` · Serving ${product.serving_size}`}
              </Typography>
            </Box>
            <InteractionButtons productId={product.product_id} size="medium" />
          </Stack>

          <Stack direction="row" spacing={1.5} useFlexGap sx={{ mt: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            <NutriScoreBadge grade={product.nutriscore_grade} size="large" />
            {product.nova_group && <Chip label={`NOVA group ${product.nova_group}`} variant="outlined" />}
            {product.ecoscore_grade && <Chip label={`Eco-Score ${product.ecoscore_grade.toUpperCase()}`} variant="outlined" color="success" />}
          </Stack>

          <Box sx={{ my: 3 }}>
            <SuitabilityPanel key={product.product_id} productId={product.product_id} />
          </Box>

          <Divider sx={{ mb: 3 }} />

          <Typography variant="overline" color="text.secondary">
            Ingredients
          </Typography>
          <Typography sx={{ mb: 3, mt: 0.5 }}>{product.ingredients_text || 'No ingredients listed.'}</Typography>

          <TagList title="Allergens" tags={product.allergens} color="error" />
          <TagList title="May contain traces of" tags={product.traces} color="warning" />
          <TagList title="Labels" tags={product.labels} color="success" />
          <TagList title="Categories" tags={product.categories} />

          <Button
            component={RouterLink}
            to={`/similar-foods/${encodeURIComponent(product.product_id)}`}
            variant="outlined"
            startIcon={<TravelExplore />}
          >
            Find similar foods
          </Button>
        </Grid>
      </Grid>
    </>
  );
}
