import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ALICE, renderWithProviders } from '../test/render';
import Recommendations from './Recommendations';
import CheckSuitabilityPage from './CheckSuitabilityPage';
import * as recommendationsApi from '../api/recommendationsApi';
import * as foodApi from '../api/foodApi';

vi.mock('../api/recommendationsApi');
vi.mock('../api/foodApi');

const card = (id, name, extra = {}) => ({ product_id: id, product_name: name, brands: 'Brand', ...extra });

beforeEach(() => {
  vi.resetAllMocks();
});

describe('Recommendations', () => {
  it('loads the recommender for the current URL', async () => {
    recommendationsApi.getPopularRecommendations.mockResolvedValue({
      recommendations: [card('1', 'Firm Tofu', { popularity_score: 15 }), card('2', 'Crisps', { popularity_score: 9 })],
    });
    renderWithProviders(<Recommendations />, { route: '/popular-recommendations' });

    expect(await screen.findByText('Firm Tofu')).toBeInTheDocument();
    expect(screen.getByText('Popularity 15')).toBeInTheDocument();
    expect(recommendationsApi.getPopularRecommendations).toHaveBeenCalledWith(ALICE.id, 8);
    expect(screen.getByRole('tab', { name: 'Popular' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows errors with a retry', async () => {
    recommendationsApi.getMLRecommendations
      .mockRejectedValueOnce(new Error('The SVD model has not been trained yet.'))
      .mockResolvedValueOnce({ recommendations: [card('3', 'Oat Milk', { predicted_rating: 4.24 })] });
    renderWithProviders(<Recommendations />, { route: '/ml-recommendations' });

    expect(await screen.findByText('The SVD model has not been trained yet.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Predicted 4.2 / 5')).toBeInTheDocument();
  });

  it('shows an empty state', async () => {
    recommendationsApi.getContentBasedRecommendations.mockResolvedValue({ recommendations: [] });
    renderWithProviders(<Recommendations />, { route: '/contentBased-recommendations' });
    expect(await screen.findByText('No recommendations yet')).toBeInTheDocument();
  });
});

describe('CheckSuitabilityPage', () => {
  it('searches, then checks the selected product', async () => {
    foodApi.searchFoods.mockResolvedValue({ products: [card('10', 'Whole Milk'), card('11', 'Oat Milk')] });
    foodApi.checkFoodSuitability.mockResolvedValue({
      product_name: 'Whole Milk',
      is_suitable: false,
      allergen_violations: ['milk'],
      restriction_violations: [],
      disliked_violations: [],
    });
    renderWithProviders(<CheckSuitabilityPage />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Product name' }), 'milk');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(foodApi.searchFoods).toHaveBeenCalledWith({ name: 'milk', limit: 24 }));

    await userEvent.click(await screen.findByRole('button', { name: /Whole Milk/ }));
    expect(foodApi.checkFoodSuitability).toHaveBeenCalledWith('10', ALICE.id);
    expect(await screen.findByText('Not suitable for you')).toBeInTheDocument();
  });
});
