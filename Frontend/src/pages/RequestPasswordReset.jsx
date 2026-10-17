import { useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Link, Stack, TextField, Typography } from '@mui/material';
import AuthCard from '../components/AuthCard';
import { requestPasswordReset } from '../api/authApi';

export default function RequestPasswordReset() {
  const [username, setUsername] = useState('');
  const [token, setToken] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await requestPasswordReset(username.trim());
      setToken(data.reset_token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title="Reset your password"
      subtitle="Enter your username to get a reset token."
      footer={
        <Link component={RouterLink} to="/login" variant="body2">
          Back to log in
        </Link>
      }
    >
      {token ? (
        <Stack spacing={2}>
          <Alert severity="success">
            Reset token created. It is valid for 15 minutes.
          </Alert>
          <Typography variant="body2" color="text.secondary">
            This demo has no email service, so the token is shown here instead of being emailed.
          </Typography>
          <Box
            sx={{ p: 1.5, bgcolor: 'background.default', borderRadius: 2, fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}
          >
            {token}
          </Box>
          <Button
            variant="contained"
            size="large"
            component={RouterLink}
            to={`/reset-password/confirm?token=${encodeURIComponent(token)}`}
          >
            Choose a new password
          </Button>
        </Stack>
      ) : (
        <Stack component="form" spacing={2} onSubmit={handleSubmit}>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField
            label="Username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            autoFocus
            required
          />
          <Button type="submit" variant="contained" size="large" disabled={loading}>
            {loading ? 'Requesting…' : 'Get reset token'}
          </Button>
        </Stack>
      )}
    </AuthCard>
  );
}
