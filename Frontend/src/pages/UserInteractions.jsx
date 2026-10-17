import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert,
  Box,
  Chip,
  IconButton,
  Link,
  List,
  ListItem,
  ListItemText,
  Paper,
  Skeleton,
  Tab,
  Tabs,
  Tooltip,
} from '@mui/material';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import History from '@mui/icons-material/History';
import { formatDistanceToNow } from 'date-fns';
import { EmptyState } from '../components/FoodGrid';
import PageHeader from '../components/PageHeader';
import { deleteInteraction, fetchUserInteractions } from '../api/interactionsApi';
import { useAuth, useInteractions, useNotify } from '../context/contexts';

const TYPES = {
  viewed: { label: 'Viewed', color: 'info' },
  liked: { label: 'Liked', color: 'success' },
  disliked: { label: 'Disliked', color: 'error' },
  added_to_favorites: { label: 'Favourite', color: 'secondary' },
};

export default function UserInteractions() {
  const { user } = useAuth();
  const { refresh } = useInteractions();
  const notify = useNotify();
  const [interactions, setInteractions] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    fetchUserInteractions(user.id)
      .then((data) => setInteractions(data.interactions))
      .catch((err) => setError(err.message));
  }, [user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async (interaction) => {
    try {
      await deleteInteraction(interaction._id);
      setInteractions((prev) => prev.filter((item) => item._id !== interaction._id));
      refresh();
      notify('Interaction removed');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const counts = useMemo(() => {
    const result = { all: interactions?.length || 0 };
    for (const item of interactions || []) result[item.interaction_type] = (result[item.interaction_type] || 0) + 1;
    return result;
  }, [interactions]);

  const shown = (interactions || []).filter((item) => filter === 'all' || item.interaction_type === filter);

  return (
    <>
      <PageHeader
        icon={<History />}
        title="My interactions"
        subtitle="Everything you've viewed, liked, disliked or favourited. The recommenders learn from this list."
      />
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Paper variant="outlined">
        <Tabs value={filter} onChange={(_, value) => setFilter(value)} variant="scrollable" sx={{ borderBottom: 1, borderColor: 'divider', px: 1 }}>
          <Tab value="all" label={`All (${counts.all})`} />
          {Object.entries(TYPES).map(([type, { label }]) => (
            <Tab key={type} value={type} label={`${label} (${counts[type] || 0})`} />
          ))}
        </Tabs>

        {!interactions ? (
          <Box sx={{ p: 2 }}>
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} height={56} />
            ))}
          </Box>
        ) : shown.length === 0 ? (
          <EmptyState
            title="Nothing here yet"
            message="Like, dislike or favourite products while browsing and they'll show up here."
          />
        ) : (
          <List disablePadding>
            {shown.map((item) => {
              const type = TYPES[item.interaction_type] || { label: item.interaction_type, color: 'default' };
              return (
                <ListItem
                  key={item._id}
                  divider
                  secondaryAction={
                    <Tooltip title="Remove">
                      <IconButton edge="end" aria-label="Remove interaction" onClick={() => handleDelete(item)}>
                        <DeleteOutline />
                      </IconButton>
                    </Tooltip>
                  }
                >
                  <Chip label={type.label} color={type.color} size="small" variant="outlined" sx={{ mr: 2, minWidth: 86 }} />
                  <ListItemText
                    primary={
                      <Link component={RouterLink} to={`/food/${encodeURIComponent(item.product_id)}`} underline="hover" color="inherit">
                        {item.product_name || item.product_id}
                      </Link>
                    }
                    secondary={item.timestamp && formatDistanceToNow(new Date(item.timestamp), { addSuffix: true })}
                  />
                </ListItem>
              );
            })}
          </List>
        )}
      </Paper>
    </>
  );
}
