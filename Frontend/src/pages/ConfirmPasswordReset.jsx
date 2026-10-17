import { useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import { Alert, Button, Link, Stack, TextField } from '@mui/material';
import AuthCard from '../components/AuthCard';
import { confirmPasswordReset } from '../api/authApi';
import { useNotify } from '../context/contexts';

export default function ConfirmPasswordReset() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await confirmPasswordReset(token.trim(), password);
      notify('Password changed. You can log in now.');
      navigate('/login');
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Choose a new password"
      footer={
        <Link component={RouterLink} to="/reset-password" variant="body2">
          Need a new token?
        </Link>
      }
    >
      <Stack component="form" spacing={2} onSubmit={handleSubmit}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField
          label="Reset token"
          value={token}
          onChange={(event) => setToken(event.target.value)}
          multiline={!searchParams.get('token')}
          minRows={2}
          required
        />
        <TextField
          label="New password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="new-password"
          helperText="At least 8 characters"
          slotProps={{ htmlInput: { minLength: 8, maxLength: 128 } }}
          autoFocus={Boolean(searchParams.get('token'))}
          required
        />
        <Button type="submit" variant="contained" size="large" disabled={loading}>
          {loading ? 'Saving…' : 'Set new password'}
        </Button>
      </Stack>
    </AuthCard>
  );
}
