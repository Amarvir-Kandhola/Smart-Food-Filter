import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1';
export const TOKEN_KEY = 'token';
export const AUTH_EXPIRED_EVENT = 'auth:expired';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Turns any axios/FastAPI error into a sentence a user can read
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error instanceof ApiError) return error.message;

  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    // FastAPI validation errors: [{ loc: [...], msg: '...' }]
    return detail.map((item) => item.msg?.replace(/^Value error, /, '') || String(item)).join('. ');
  }
  if (detail && typeof detail === 'object') return detail.message || JSON.stringify(detail);

  if (error.code === 'ECONNABORTED') return 'The server took too long to respond.';
  if (error.request && !error.response) {
    return `Cannot reach the server at ${API_URL}. Is the backend running?`;
  }
  return error.message || fallback;
}

const client = axios.create({ baseURL: API_URL, timeout: 120_000 });

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    // A stored token was rejected: it expired or was revoked, so sign the user out
    if (status === 401 && error.config?.headers?.Authorization) {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    return Promise.reject(new ApiError(getErrorMessage(error), status));
  },
);

export default client;
