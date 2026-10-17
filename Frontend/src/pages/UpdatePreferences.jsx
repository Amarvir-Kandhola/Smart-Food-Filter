import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Autocomplete,
  Button,
  Card,
  CardContent,
  Chip,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Tune from '@mui/icons-material/Tune';
import PageHeader from '../components/PageHeader';
import { getPreferenceOptions, getPreferences, updatePreferences } from '../api/userApi';
import { useAuth, useNotify } from '../context/contexts';

const DISLIKE_SUGGESTIONS = ['mushrooms', 'olives', 'onion', 'garlic', 'coriander', 'anchovies', 'brussels sprouts', 'coconut', 'aubergine'];

function ChipPicker({ title, description, options, selected, onChange, color }) {
  const toggle = (option) =>
    onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);

  return (
    <Card>
      <CardContent sx={{ p: 3 }}>
        <Typography variant="h6">{title}</Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {description}
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {options.map((option) => {
            const active = selected.includes(option);
            return (
              <Chip
                key={option}
                label={option}
                color={active ? color : 'default'}
                variant={active ? 'filled' : 'outlined'}
                onClick={() => toggle(option)}
                aria-pressed={active}
                sx={{ textTransform: 'capitalize' }}
              />
            );
          })}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function UpdatePreferences() {
  const { user } = useAuth();
  const notify = useNotify();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [options, setOptions] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([getPreferenceOptions(), getPreferences(user.id)])
      .then(([opts, prefs]) => {
        // Keep any saved values that are no longer offered as options
        setOptions({
          dietary_restrictions: [...new Set([...opts.dietary_restrictions, ...prefs.dietary_restrictions])],
          allergens: [...new Set([...opts.allergens, ...prefs.allergens])],
        });
        setPreferences(prefs);
      })
      .catch((err) => setError(err.message));
  }, [user.id]);

  const set = (key) => (value) => setPreferences((prev) => ({ ...prev, [key]: value }));

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updatePreferences(user.id, preferences);
      notify('Preferences saved');
      navigate('/profile');
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave}>
      <PageHeader
        icon={<Tune />}
        title="Dietary preferences"
        subtitle="Used by the suitability check and every recommender, so you only see foods that fit."
      />
      {state?.welcome && (
        <Alert severity="success" sx={{ mb: 3 }}>
          Welcome! Tell us what you can and can&apos;t eat to personalise the site. You can change this any time.
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {!preferences || !options ? (
        <Stack spacing={3}>
          <Skeleton variant="rounded" height={150} />
          <Skeleton variant="rounded" height={150} />
          <Skeleton variant="rounded" height={120} />
        </Stack>
      ) : (
        <Stack spacing={3}>
          <ChipPicker
            title="Dietary restrictions"
            description="Products that break these are marked unsuitable."
            options={options.dietary_restrictions}
            selected={preferences.dietary_restrictions}
            onChange={set('dietary_restrictions')}
            color="primary"
          />
          <ChipPicker
            title="Allergens"
            description="Products containing these are always filtered out."
            options={options.allergens}
            selected={preferences.allergens}
            onChange={set('allergens')}
            color="error"
          />
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6">Disliked ingredients</Typography>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Type an ingredient and press Enter. Products listing it are filtered out.
              </Typography>
              <Autocomplete
                multiple
                freeSolo
                options={DISLIKE_SUGGESTIONS}
                value={preferences.disliked_ingredients}
                onChange={(_, value) => set('disliked_ingredients')([...new Set(value.map((v) => v.trim().toLowerCase()).filter(Boolean))])}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => {
                    const { key, ...itemProps } = getTagProps({ index });
                    return <Chip key={key} label={option} color="secondary" {...itemProps} />;
                  })
                }
                renderInput={(params) => <TextField {...params} placeholder="e.g. mushrooms" />}
              />
            </CardContent>
          </Card>
          <Stack direction="row" spacing={1.5} sx={{ justifyContent: 'flex-end' }}>
            <Button onClick={() => navigate('/profile')}>Cancel</Button>
            <Button type="submit" variant="contained" size="large" disabled={saving}>
              {saving ? 'Saving…' : 'Save preferences'}
            </Button>
          </Stack>
        </Stack>
      )}
    </form>
  );
}
