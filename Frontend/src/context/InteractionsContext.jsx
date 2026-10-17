import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchUserInteractions, logInteraction } from '../api/interactionsApi';
import { InteractionsContext, useAuth, useNotify } from './contexts';

const EMPTY_STATE = { viewed: false, liked: false, disliked: false, added_to_favorites: false };

const MESSAGES = {
  liked: ['Liked', 'Like removed'],
  disliked: ['Disliked', 'Dislike removed'],
  added_to_favorites: ['Added to favourites', 'Removed from favourites'],
};

// Keeps the logged-in user's like/dislike/favourite state for every product, so buttons
// show the right state on every page
export function InteractionsProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const notify = useNotify();
  const [states, setStates] = useState({});

  const refresh = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await fetchUserInteractions(user.id);
      const next = {};
      for (const item of data.interactions) {
        next[item.product_id] = { ...(next[item.product_id] || EMPTY_STATE), [item.interaction_type]: true };
      }
      setStates(next);
    } catch {
      // buttons just start un-highlighted if this fails
    }
  }, [user?.id]);

  useEffect(() => {
    setStates({});
    if (isAuthenticated) refresh();
  }, [isAuthenticated, refresh]);

  const stateFor = useCallback((productId) => states[productId] || EMPTY_STATE, [states]);

  const toggle = useCallback(
    async (productId, type) => {
      try {
        const result = await logInteraction(productId, type);
        setStates((prev) => ({ ...prev, [result.product_id]: result.state, [productId]: result.state }));
        const [on, off] = MESSAGES[type] || ['Saved', 'Removed'];
        notify(result.active ? on : off);
      } catch (error) {
        notify(error.message, 'error');
      }
    },
    [notify],
  );

  const recordView = useCallback(async (productId) => {
    try {
      const result = await logInteraction(productId, 'viewed');
      setStates((prev) => ({ ...prev, [productId]: result.state }));
    } catch {
      // a missed view isn't worth bothering the user about
    }
  }, []);

  const value = useMemo(() => ({ stateFor, toggle, recordView, refresh }), [stateFor, toggle, recordView, refresh]);
  return <InteractionsContext.Provider value={value}>{children}</InteractionsContext.Provider>;
}
