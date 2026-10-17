import client, { ApiError } from './client';

// The health endpoint answers 503 with a body when a database is down; return it either way
export const healthCheck = () =>
  client
    .get('/health/', { validateStatus: (status) => status === 200 || status === 503 })
    .then((r) => r.data)
    .catch((error) => {
      throw error instanceof ApiError ? error : new ApiError(String(error));
    });

export const trainSVDmodel = () => client.post('/recommendations/train-svd-model', null, { timeout: 0 }).then((r) => r.data);
