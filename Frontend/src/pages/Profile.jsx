import { useEffect, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Grid,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import DeleteForever from '@mui/icons-material/DeleteForever';
import Edit from '@mui/icons-material/Edit';
import History from '@mui/icons-material/History';
import { deleteAccount, getPreferences } from '../api/userApi';
import { fetchUserInteractions } from '../api/interactionsApi';
import { useAuth, useNotify } from '../context/contexts';

const PREFERENCE_GROUPS = [
  { key: 'dietary_restrictions', label: 'Dietary restrictions', color: 'primary' },
  { key: 'allergens', label: 'Allergens', color: 'error' },
  { key: 'disliked_ingredients', label: 'Disliked ingredients', color: 'secondary' },
];

const STAT_LABELS = [
  ['viewed', 'Viewed'],
  ['liked', 'Liked'],
  ['added_to_favorites', 'Favourites'],
  ['disliked', 'Disliked'],
];

export default function Profile() {
  const { user, logout } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const [preferences, setPreferences] = useState(null);
  const [counts, setCounts] = useState(null);
  const [error, setError] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    getPreferences(user.id).then(setPreferences).catch((err) => setError(err.message));
    fetchUserInteractions(user.id)
      .then((data) => setCounts(data.interaction_counts))
      .catch(() => setCounts(null));
  }, [user.id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteAccount(user.id);
      await logout();
      notify('Your account has been deleted.');
      navigate('/');
    } catch (err) {
      setError(err.message);
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  const hasPreferences = preferences && PREFERENCE_GROUPS.some(({ key }) => preferences[key]?.length);

  return (
    <>
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 4 }}>
        <Avatar sx={{ width: 64, height: 64, bgcolor: 'secondary.main', fontSize: 28 }}>
          {user.username[0]?.toUpperCase()}
        </Avatar>
        <Box>
          <Typography variant="h4" component="h1">
            {user.username}
          </Typography>
          <Typography color="text.secondary">Account #{user.id}</Typography>
        </Box>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 8 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Dietary preferences</Typography>
                <Button component={RouterLink} to="/profile/preferences" startIcon={<Edit />} variant="outlined" size="small">
                  Edit
                </Button>
              </Stack>
              {!preferences ? (
                <Skeleton variant="rounded" height={120} />
              ) : !hasPreferences ? (
                <Alert severity="info">
                  You haven&apos;t set any preferences yet. Add them so checks and recommendations fit your diet.
                </Alert>
              ) : (
                <Stack spacing={2.5}>
                  {PREFERENCE_GROUPS.map(({ key, label, color }) => (
                    <Box key={key}>
                      <Typography variant="overline" color="text.secondary">
                        {label}
                      </Typography>
                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', mt: 0.5 }}>
                        {preferences[key]?.length ? (
                          preferences[key].map((item) => <Chip key={item} label={item} color={color} variant="outlined" />)
                        ) : (
                          <Typography color="text.secondary">None</Typography>
                        )}
                      </Stack>
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 4 }}>
          <Card sx={{ height: '100%' }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Your activity
              </Typography>
              <Grid container spacing={1.5}>
                {STAT_LABELS.map(([key, label]) => (
                  <Grid key={key} size={6}>
                    <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                      <Typography variant="h5">{counts ? counts[key] : '–'}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {label}
                      </Typography>
                    </Box>
                  </Grid>
                ))}
              </Grid>
              <Button component={RouterLink} to="/profile/interactions" startIcon={<History />} fullWidth sx={{ mt: 2 }}>
                View all interactions
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={12}>
          <Card sx={{ borderColor: 'error.light' }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h6">Delete account</Typography>
                  <Typography color="text.secondary">
                    Permanently removes your account, preferences and interactions.
                  </Typography>
                </Box>
                <Button color="error" variant="outlined" startIcon={<DeleteForever />} onClick={() => setConfirmOpen(true)}>
                  Delete account
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Dialog open={confirmOpen} onClose={() => !deleting && setConfirmOpen(false)}>
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This permanently deletes {user.username}, your preferences and all your interactions. It cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained" disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete account'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
