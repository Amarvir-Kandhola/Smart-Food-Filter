import {
  getCollaborativeRecommendations,
  getContentBasedRecommendations,
  getMLRecommendations,
  getPopularRecommendations,
  getPreferenceRecommendations,
} from '../api/recommendationsApi';

const percent = (value) => `${Math.round(value * 100)}% match`;

// Each recommender keeps its original URL
export const RECOMMENDERS = [
  {
    path: '/preferences-recommendations',
    label: 'For your diet',
    description: 'Random products that fit your dietary restrictions, allergens and dislikes.',
    fetch: getPreferenceRecommendations,
    defaultCount: 12,
    emptyMessage: 'No products matched every preference. Try relaxing your preferences.',
  },
  {
    path: '/contentBased-recommendations',
    label: 'Similar to your likes',
    description: 'Content-based filtering: products whose ingredients and categories resemble the ones you liked, favourited or viewed.',
    fetch: getContentBasedRecommendations,
    metaFor: (food) => percent(food.score),
    defaultCount: 8,
    emptyMessage: 'Like a few products first, then come back here.',
  },
  {
    path: '/collaborative-recommendations',
    label: 'People like you',
    description: 'Collaborative filtering: foods liked by users whose interactions resemble yours.',
    fetch: getCollaborativeRecommendations,
    defaultCount: 8,
    emptyMessage: 'No similar users yet. Interact with more products to find people with similar taste.',
  },
  {
    path: '/popular-recommendations',
    label: 'Popular',
    description: 'The most liked and favourited products across all users, filtered for your preferences.',
    fetch: getPopularRecommendations,
    metaFor: (food) => `Popularity ${food.popularity_score}`,
    defaultCount: 8,
    emptyMessage: 'Nobody has liked anything yet.',
  },
  {
    path: '/ml-recommendations',
    label: 'Machine learning',
    description: 'An SVD matrix-factorisation model predicts how much you would like each product. Retrain it on the System page after new interactions.',
    fetch: getMLRecommendations,
    metaFor: (food) => `Predicted ${food.predicted_rating.toFixed(1)} / 5`,
    defaultCount: 8,
    emptyMessage: 'The model has no confident predictions for you yet.',
  },
];
