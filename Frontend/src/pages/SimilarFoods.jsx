import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@mui/material';
import ArrowBack from '@mui/icons-material/ArrowBack';
import TravelExplore from '@mui/icons-material/TravelExplore';
import FoodGrid from '../components/FoodGrid';
import PageHeader from '../components/PageHeader';
import { getFoodById } from '../api/foodApi';
import { getSimilarFoods } from '../api/recommendationsApi';

export default function SimilarFoods() {
  const { product_id: productId } = useParams();
  const [searchParams] = useSearchParams();
  const count = Math.min(100, Math.max(1, Number(searchParams.get('num')) || 10));
  const [source, setSource] = useState(null);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSimilarFoods(productId, count);
      setFoods(data.recommendations);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [productId, count]);

  useEffect(() => {
    load();
    getFoodById(productId).then(setSource).catch(() => setSource(null));
  }, [load, productId]);

  return (
    <>
      <PageHeader
        icon={<TravelExplore />}
        title="Similar foods"
        subtitle={source ? `Products most similar to ${source.product_name}.` : 'Products with similar names, ingredients and categories.'}
        actions={
          <Button component={RouterLink} to="/find-similar" startIcon={<ArrowBack />} variant="outlined">
            New search
          </Button>
        }
      />
      <FoodGrid
        foods={foods}
        loading={loading}
        error={error}
        onRetry={load}
        metaFor={(food) => `${Math.round(food.similarity * 100)}% similar`}
        skeletons={Math.min(count, 8)}
        emptyTitle="No similar foods found"
      />
    </>
  );
}
