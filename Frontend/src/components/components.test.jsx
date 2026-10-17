import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FoodCard from './FoodCard';
import Navbar from './Navbar';
import SuitabilityResult from './SuitabilityResult';
import { fakeAuth, fakeInteractions, renderWithProviders } from '../test/render';

const FOOD = {
  product_id: '0009542016159',
  product_name: 'Lindor Caramel Truffles',
  brands: 'Lindt',
  nutriscore_grade: 'e',
  nova_group: 4,
  image_url: null,
};

describe('FoodCard', () => {
  it('shows the product and links to its page', () => {
    renderWithProviders(<FoodCard food={FOOD} meta="92% match" />);
    expect(screen.getByRole('heading', { name: 'Lindor Caramel Truffles' })).toBeInTheDocument();
    expect(screen.getByText('Lindt')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Nutri-Score E' })).toBeInTheDocument();
    expect(screen.getByText('NOVA 4')).toBeInTheDocument();
    expect(screen.getByText('92% match')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View details' })).toHaveAttribute('href', '/food/0009542016159');
  });

  it('hides interaction buttons when logged out', () => {
    renderWithProviders(<FoodCard food={FOOD} />, { auth: fakeAuth({ user: null }) });
    expect(screen.queryByRole('button', { name: 'Like' })).not.toBeInTheDocument();
  });

  it('reflects and toggles interaction state', async () => {
    const interactions = fakeInteractions({
      stateFor: () => ({ viewed: true, liked: true, disliked: false, added_to_favorites: false }),
    });
    renderWithProviders(<FoodCard food={FOOD} />, { interactions });
    expect(screen.getByRole('button', { name: 'Like' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Dislike' })).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(screen.getByRole('button', { name: 'Favourite' }));
    expect(interactions.toggle).toHaveBeenCalledWith('0009542016159', 'added_to_favorites');
  });

  it('can be selected', async () => {
    let picked = null;
    renderWithProviders(<FoodCard food={FOOD} selectable onSelect={(food) => (picked = food)} />);
    await userEvent.click(screen.getByRole('button', { name: /Lindor Caramel Truffles/ }));
    expect(picked).toBe(FOOD);
  });
});

describe('SuitabilityResult', () => {
  it('lists each kind of conflict', () => {
    renderWithProviders(
      <SuitabilityResult
        result={{
          product_name: 'Cream of Mushroom Soup',
          is_suitable: false,
          allergen_violations: ['milk'],
          restriction_violations: ['cream'],
          disliked_violations: [],
        }}
      />,
    );
    expect(screen.getByText('Not suitable for you')).toBeInTheDocument();
    expect(screen.getByText('milk')).toBeInTheDocument();
    expect(screen.getByText('cream')).toBeInTheDocument();
    expect(screen.queryByText('Disliked ingredients')).not.toBeInTheDocument();
  });

  it('nudges users without preferences', () => {
    renderWithProviders(
      <SuitabilityResult
        result={{ product_name: 'Tofu', is_suitable: true, preferences: { allergens: [], dietary_restrictions: [] } }}
      />,
    );
    expect(screen.getByText('Suitable for you')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Set preferences' })).toHaveAttribute('href', '/profile/preferences');
  });

  it('warns about traces of an allergen', () => {
    renderWithProviders(
      <SuitabilityResult
        result={{ product_name: 'KitKat', is_suitable: true, trace_warnings: ['peanuts'], preferences: { allergens: ['peanuts'] } }}
      />,
    );
    expect(screen.getByText('Suitable for you')).toBeInTheDocument();
    expect(screen.getByText('peanuts')).toBeInTheDocument();
    expect(screen.getByText(/May contain traces of/)).toBeInTheDocument();
  });
});

describe('Navbar', () => {
  it('offers log in and sign up when logged out', () => {
    renderWithProviders(<Navbar />, { auth: fakeAuth({ user: null }) });
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Check a food' })).not.toBeInTheDocument();
  });

  it('shows member links and the account menu when logged in', async () => {
    renderWithProviders(<Navbar />, { route: '/check-food' });
    expect(screen.getByRole('link', { name: 'Check a food' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /alice/ }));
    expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();
  });
});
