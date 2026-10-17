import client from './client';

export const signup = (username, password) =>
  client.post('/auth/signup/', { username, password }).then((r) => r.data);

export const login = (username, password) =>
  client.post('/auth/login/', { username, password }).then((r) => r.data);

export const logout = () => client.post('/auth/logout/').then((r) => r.data);

export const getMe = () => client.get('/users/me').then((r) => r.data);

export const requestPasswordReset = (username) =>
  client.post('/auth/reset-password/', { username }).then((r) => r.data);

export const confirmPasswordReset = (token, newPassword) =>
  client.post('/auth/reset-password/confirm/', { token, new_password: newPassword }).then((r) => r.data);
