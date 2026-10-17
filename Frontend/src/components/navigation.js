// Site navigation, shared by the desktop bar and the mobile drawer

export const FOOD_LINKS = [
  { to: '/browse', label: 'Browse' },
  { to: '/search', label: 'Search' },
  { to: '/scan-barcode', label: 'Scan barcode' },
  { to: '/find-similar', label: 'Similar foods' },
];

export const MEMBER_LINKS = [
  { to: '/check-food', label: 'Check a food' },
  { to: '/preferences-recommendations', label: 'Recommendations', match: '-recommendations' },
];

export const ACCOUNT_LINKS = [
  { to: '/profile', label: 'Profile' },
  { to: '/profile/preferences', label: 'Preferences' },
  { to: '/profile/interactions', label: 'My interactions' },
];

export const SYSTEM_LINK = { to: '/config', label: 'System' };

export function isActive(link, pathname) {
  if (link.match) return pathname.includes(link.match);
  return pathname === link.to;
}
