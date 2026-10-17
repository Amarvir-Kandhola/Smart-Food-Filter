import client from './client';

// Returns { active, state: { viewed, liked, disliked, added_to_favorites } } for the product
export const logInteraction = (productId, interactionType) =>
  client.post('/interactions/', { product_id: productId, interaction_type: interactionType }).then((r) => r.data);

export const deleteInteraction = (interactionId) =>
  client.delete(`/interactions/${interactionId}`).then((r) => r.data);

export const fetchUserInteractions = (userId) => client.get(`/interactions/${userId}`).then((r) => r.data);
