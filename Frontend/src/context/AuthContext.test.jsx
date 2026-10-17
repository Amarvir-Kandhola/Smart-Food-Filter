import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { AuthProvider } from './AuthContext';
import { useAuth } from './contexts';
import { AUTH_EXPIRED_EVENT, TOKEN_KEY } from '../api/client';
import * as authApi from '../api/authApi';

vi.mock('../api/authApi');

// An unsigned JWT is enough: the frontend only reads the expiry
const jwt = (expSecondsFromNow) => {
  const encode = (value) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  return `${encode({ alg: 'none' })}.${encode({ sub: 'alice', exp: Math.floor(Date.now() / 1000) + expSecondsFromNow })}.sig`;
};

let auth;
function Probe() {
  auth = useAuth();
  return <span>{auth.isAuthenticated ? `in as ${auth.user.username}` : 'logged out'}</span>;
}

const renderAuth = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

beforeEach(() => {
  vi.resetAllMocks();
});

describe('AuthProvider', () => {
  it('logs in and stores the session', async () => {
    authApi.login.mockResolvedValue({ access_token: jwt(600), user: { id: 1, username: 'alice' } });
    renderAuth();
    expect(screen.getByText('logged out')).toBeInTheDocument();

    await act(() => auth.login('alice', 'password123'));
    expect(screen.getByText('in as alice')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_KEY)).toBeTruthy();
  });

  it('restores a stored session after checking it with the server', async () => {
    localStorage.setItem(TOKEN_KEY, jwt(600));
    authApi.getMe.mockResolvedValue({ id: 1, username: 'alice' });
    renderAuth();
    await waitFor(() => expect(screen.getByText('in as alice')).toBeInTheDocument());
    expect(auth.ready).toBe(true);
  });

  it('drops expired stored tokens without calling the server', () => {
    localStorage.setItem(TOKEN_KEY, jwt(-60));
    renderAuth();
    expect(screen.getByText('logged out')).toBeInTheDocument();
    expect(authApi.getMe).not.toHaveBeenCalled();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  it('logs out when the API reports the token expired', async () => {
    authApi.login.mockResolvedValue({ access_token: jwt(600), user: { id: 1, username: 'alice' } });
    renderAuth();
    await act(() => auth.login('alice', 'password123'));
    act(() => window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT)));
    expect(screen.getByText('logged out')).toBeInTheDocument();
  });

  it('clears the session on logout even if the server is unreachable', async () => {
    authApi.login.mockResolvedValue({ access_token: jwt(600), user: { id: 1, username: 'alice' } });
    authApi.logout.mockRejectedValue(new Error('Network Error'));
    renderAuth();
    await act(() => auth.login('alice', 'password123'));
    await act(() => auth.logout());
    expect(screen.getByText('logged out')).toBeInTheDocument();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
