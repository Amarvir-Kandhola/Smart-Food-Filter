import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material';
import AuthCard from '../components/AuthCard';
import { useAuth } from '../context/contexts';

const MIN_PASSWORD = 8;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const mismatch = confirm.length > 0 && confirm !== password;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (mismatch) return;
    setError(null);
    setLoading(true);
    try {
      await register(username.trim(), password);
      // New users start by telling us what they can and can't eat
      navigate('/profile/preferences', { replace: true, state: { welcome: true } });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="Save your dietary preferences and get personalised suggestions."
      footer={
        <Typography variant="body2" color="text.secondary">
          Already have an account?{' '}
          <Link component={RouterLink} to="/login">
            Log in
          </Link>
        </Typography>
      }
    >
      <Stack component="form" spacing={2} onSubmit={handleSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          helperText="At least 3 characters"
          slotProps={{ htmlInput: { minLength: 3, maxLength: 50 } }}
          autoFocus
          required
        />
        <TextField
          label="Password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          helperText={`At least ${MIN_PASSWORD} characters`}
          slotProps={{ htmlInput: { minLength: MIN_PASSWORD, maxLength: 128 } }}
          required
        />
        <TextField
          label="Confirm password"
          type="password"
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          autoComplete="new-password"
          error={mismatch}
          helperText={mismatch ? 'Passwords do not match' : ' '}
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={loading || mismatch}>
          {loading ? 'Creating account…' : 'Create account'}
        </Button>
      </Stack>
    </AuthCard>
  );
}
