import { useCallback, useState } from 'react';
import { searchFoods } from '../api/foodApi';

// State for a SearchBar-driven product search
export default function useFoodSearch(limit = 24) {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);

  const search = useCallback(
    async (params) => {
      setLoading(true);
      setError(null);
      setSearched(true);
      try {
        const data = await searchFoods({ ...params, limit });
        setResults(data.products);
      } catch (err) {
        setError(err.message);
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [limit],
  );

  return { results, loading, error, searched, search };
}
