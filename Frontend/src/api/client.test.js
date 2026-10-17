import { afterEach, describe, expect, it, vi } from 'vitest';
import client, { API_URL, ApiError, AUTH_EXPIRED_EVENT, TOKEN_KEY, getErrorMessage } from './client';

const axiosError = (status, data) => ({ response: { status, data }, request: {} });

describe('getErrorMessage', () => {
  it('uses FastAPI string details', () => {
    expect(getErrorMessage(axiosError(404, { detail: 'Food item not found' }))).toBe('Food item not found');
  });

  it('joins validation errors', () => {
    const detail = [{ msg: 'Value error, Unknown dietary restriction(s): carnivore' }, { msg: 'Field required' }];
    expect(getErrorMessage(axiosError(422, { detail }))).toBe('Unknown dietary restriction(s): carnivore. Field required');
  });

  it('explains when the backend is unreachable', () => {
    expect(getErrorMessage({ request: {}, message: 'Network Error' })).toBe(
      `Cannot reach the server at ${API_URL}. Is the backend running?`,
    );
  });

  it('falls back to a generic message', () => {
    expect(getErrorMessage(null)).toMatch(/Something went wrong/);
  });
});

describe('client', () => {
  const originalAdapter = client.defaults.adapter;
  afterEach(() => {
    client.defaults.adapter = originalAdapter;
  });

  function respondWith(status, data) {
    const seen = [];
    client.defaults.adapter = async (config) => {
      seen.push(config);
      const response = { status, data, headers: {}, config, statusText: '' };
      if (status >= 400) {
        const error = new Error(`Request failed with status code ${status}`);
        Object.assign(error, { response, config, request: {}, isAxiosError: true });
        throw error;
      }
      return response;
    };
    return seen;
  }

  it('sends the stored token', async () => {
    localStorage.setItem(TOKEN_KEY, 'abc');
    const seen = respondWith(200, { ok: true });
    await client.get('/users/me');
    expect(seen[0].headers.Authorization).toBe('Bearer abc');
  });

  it('turns errors into ApiError and signals an expired session on 401', async () => {
    localStorage.setItem(TOKEN_KEY, 'abc');
    respondWith(401, { detail: 'Token has expired' });
    const listener = vi.fn();
    window.addEventListener(AUTH_EXPIRED_EVENT, listener);

    const error = await client.get('/users/me').catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('Token has expired');
    expect(error.status).toBe(401);
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
  });

  it('does not signal expiry for a failed login (no token sent)', async () => {
    respondWith(401, { detail: 'Invalid username or password' });
    const listener = vi.fn();
    window.addEventListener(AUTH_EXPIRED_EVENT, listener);
    await client.post('/auth/login/').catch(() => {});
    expect(listener).not.toHaveBeenCalled();
    window.removeEventListener(AUTH_EXPIRED_EVENT, listener);
  });
});
