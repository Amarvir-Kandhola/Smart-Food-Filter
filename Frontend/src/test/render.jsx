import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@mui/material';
import { vi } from 'vitest';
import theme from '../theme';
import { AuthContext, InteractionsContext, NotificationContext } from '../context/contexts';

export const ALICE = { id: 7, username: 'alice' };

export function fakeAuth(overrides = {}) {
  const loggedIn = overrides.user !== null;
  return {
    user: ALICE,
    token: loggedIn ? 'token' : null,
    ready: true,
    isAuthenticated: loggedIn,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    clearSession: vi.fn(),
    ...overrides,
  };
}

export function fakeInteractions(overrides = {}) {
  return {
    stateFor: () => ({ viewed: false, liked: false, disliked: false, added_to_favorites: false }),
    toggle: vi.fn(),
    recordView: vi.fn(),
    refresh: vi.fn(),
    ...overrides,
  };
}

// Render inside the theme, a router and stub contexts
export function renderWithProviders(
  ui,
  { auth = fakeAuth(), interactions = fakeInteractions(), notify = vi.fn(), route = '/', path = '*' } = {},
) {
  const result = render(
    <ThemeProvider theme={theme}>
      <NotificationContext.Provider value={notify}>
        <AuthContext.Provider value={auth}>
          <InteractionsContext.Provider value={interactions}>
            <MemoryRouter initialEntries={[route]}>
              <Routes>
                <Route path={path} element={ui} />
              </Routes>
            </MemoryRouter>
          </InteractionsContext.Provider>
        </AuthContext.Provider>
      </NotificationContext.Provider>
    </ThemeProvider>,
  );
  return { ...result, auth, interactions, notify };
}
