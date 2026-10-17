import client from './client';

export const getPreferences = (userId) =>
  client.get(`/users/${userId}/preferences`).then((r) => r.data.preferences);

export const updatePreferences = (userId, preferences) =>
  client.put(`/users/${userId}/preferences`, preferences).then((r) => r.data.preferences);

export const getPreferenceOptions = () => client.get('/users/preference-options').then((r) => r.data);

export const deleteAccount = (userId) => client.delete(`/users/${userId}`).then((r) => r.data);
