import { useCallback, useEffect, useMemo, useState } from 'react';
import { jwtDecode } from 'jwt-decode';
import * as authApi from '../api/authApi';
import { AUTH_EXPIRED_EVENT, TOKEN_KEY } from '../api/client';
import { AuthContext } from './contexts';

const USER_KEY = 'user';

function storedToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    const { exp } = jwtDecode(token);
    if (exp && exp * 1000 > Date.now()) return token;
  } catch {
    // not a JWT; fall through and discard it
  }
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  return null;
}

function storedUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(storedToken);
  const [user, setUser] = useState(() => (token ? storedUser() : null));
  // False while a stored token is being checked with the server
  const [ready, setReady] = useState(!token);

  const saveSession = useCallback((newToken, newUser) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Confirm a token restored from storage is still accepted
  useEffect(() => {
    if (!token || ready) return;
    let cancelled = false;
    authApi
      .getMe()
      .then((me) => !cancelled && saveSession(token, me))
      .catch((error) => !cancelled && error.status === 401 && clearSession())
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
  }, [token, ready, saveSession, clearSession]);

  // The API client fires this when the server rejects the token
  useEffect(() => {
    window.addEventListener(AUTH_EXPIRED_EVENT, clearSession);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, clearSession);
  }, [clearSession]);

  const login = useCallback(
    async (username, password) => {
      const data = await authApi.login(username, password);
      saveSession(data.access_token, data.user);
      setReady(true);
      return data.user;
    },
    [saveSession],
  );

  const register = useCallback(
    async (username, password) => {
      await authApi.signup(username, password);
      return login(username, password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    try {
      if (token) await authApi.logout();
    } catch {
      // the session is cleared locally even if the server can't be reached
    } finally {
      clearSession();
    }
  }, [token, clearSession]);

  const value = useMemo(
    () => ({ user, token, ready, isAuthenticated: Boolean(token && user), login, register, logout, clearSession }),
    [user, token, ready, login, register, logout, clearSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
