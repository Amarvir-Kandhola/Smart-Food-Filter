import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Grid, Stack, Typography } from '@mui/material';
import Insights from '@mui/icons-material/Insights';
import Refresh from '@mui/icons-material/Refresh';
import Settings from '@mui/icons-material/Settings';
import PageHeader from '../components/PageHeader';
import { healthCheck, trainSVDmodel } from '../api/configApi';
import { useAuth } from '../context/contexts';

const SERVICES = [
  ['postgres', 'PostgreSQL', 'User accounts'],
  ['mongo', 'MongoDB', 'Products, preferences and interactions'],
  ['tfidf', 'TF-IDF vectors', 'Similar-foods and content-based recommendations'],
  ['svd_model', 'SVD model', 'Machine-learning recommendations'],
  ['chatbot', 'Chatbot model', 'SmartFoodBot'],
];

function statusChip(value) {
  if (!value) return <Chip size="small" label="unknown" />;
  if (value === 'ok' || value === 'loaded') return <Chip size="small" color="success" label={value === 'ok' ? 'Connected' : 'Loaded'} />;
  if (value === 'available') return <Chip size="small" color="info" variant="outlined" label="Ready (loads on first use)" />;
  if (value === 'missing') return <Chip size="small" color="warning" variant="outlined" label="Not set up" />;
  return <Chip size="small" color="error" label={value.replace(/^error: /, 'Error: ')} />;
}

export default function ConfigPage() {
  const { isAuthenticated } = useAuth();
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [training, setTraining] = useState(false);
  const [trainResult, setTrainResult] = useState(null);

  const runHealthCheck = useCallback(async () => {
    setChecking(true);
    setHealthError(null);
    try {
      setHealth(await healthCheck());
    } catch (err) {
      setHealth(null);
      setHealthError(err.message);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  const train = async () => {
    setTraining(true);
    setTrainResult(null);
    try {
      const data = await trainSVDmodel();
      setTrainResult({ ok: true, data });
      runHealthCheck();
    } catch (err) {
      setTrainResult({ ok: false, message: err.message });
    } finally {
      setTraining(false);
    }
  };

  return (
    <>
      <PageHeader icon={<Settings />} title="System" subtitle="Service status and model maintenance." />
      <Grid container spacing={3}>
        <Grid size={{ xs: 12, md: 7 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="h6">Health check</Typography>
                <Button
                  size="small"
                  startIcon={checking ? <CircularProgress size={16} /> : <Refresh />}
                  onClick={runHealthCheck}
                  disabled={checking}
                >
                  Re-run
                </Button>
              </Stack>
              {healthError && <Alert severity="error">{healthError}</Alert>}
              {health && (
                <Alert severity={health.status === 'OK' ? 'success' : 'error'} sx={{ mb: 2 }}>
                  {health.message}
                </Alert>
              )}
              <Stack divider={<Box sx={{ borderBottom: 1, borderColor: 'divider' }} />}>
                {SERVICES.map(([key, name, purpose]) => (
                  <Stack key={key} direction="row" spacing={2} sx={{ py: 1.5, alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography sx={{ fontWeight: 600 }}>{name}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {purpose}
                      </Typography>
                    </Box>
                    {checking && !health ? <CircularProgress size={18} /> : statusChip(health?.services?.[key])}
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, md: 5 }}>
          <Card>
            <CardContent sx={{ p: 3 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                <Insights color="primary" />
                <Typography variant="h6">Retrain the SVD model</Typography>
              </Stack>
              <Typography color="text.secondary" sx={{ mb: 2 }}>
                Trains the machine-learning recommender on everyone&apos;s latest interactions. New users need this before
                they get ML recommendations.
              </Typography>
              {isAuthenticated ? (
                <Button
                  variant="contained"
                  color="secondary"
                  onClick={train}
                  disabled={training}
                  startIcon={training ? <CircularProgress size={18} color="inherit" /> : null}
                >
                  {training ? 'Training…' : 'Train model'}
                </Button>
              ) : (
                <Alert severity="info">Log in to retrain the model.</Alert>
              )}
              {trainResult &&
                (trainResult.ok ? (
                  <Alert severity="success" sx={{ mt: 2 }}>
                    Trained on {trainResult.data.ratings} ratings from {trainResult.data.users} users and{' '}
                    {trainResult.data.products} products. Hold-out RMSE: {trainResult.data.rmse}.
                  </Alert>
                ) : (
                  <Alert severity="error" sx={{ mt: 2 }}>
                    {trainResult.message}
                  </Alert>
                ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
}
