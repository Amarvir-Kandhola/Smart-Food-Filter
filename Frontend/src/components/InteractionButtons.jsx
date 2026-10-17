import { IconButton, Stack, Tooltip } from '@mui/material';
import Favorite from '@mui/icons-material/Favorite';
import FavoriteBorder from '@mui/icons-material/FavoriteBorder';
import ThumbDown from '@mui/icons-material/ThumbDown';
import ThumbDownOutlined from '@mui/icons-material/ThumbDownOutlined';
import ThumbUp from '@mui/icons-material/ThumbUp';
import ThumbUpOutlined from '@mui/icons-material/ThumbUpOutlined';
import { useAuth, useInteractions } from '../context/contexts';

const BUTTONS = [
  { type: 'liked', label: 'Like', on: <ThumbUp />, off: <ThumbUpOutlined />, color: 'primary' },
  { type: 'disliked', label: 'Dislike', on: <ThumbDown />, off: <ThumbDownOutlined />, color: 'error' },
  { type: 'added_to_favorites', label: 'Favourite', on: <Favorite />, off: <FavoriteBorder />, color: 'secondary' },
];

// Like / dislike / favourite toggles; hidden when logged out
export default function InteractionButtons({ productId, size = 'small' }) {
  const { isAuthenticated } = useAuth();
  const { stateFor, toggle } = useInteractions();
  if (!isAuthenticated || !productId) return null;
  const state = stateFor(productId);

  return (
    <Stack direction="row" spacing={0.5}>
      {BUTTONS.map(({ type, label, on, off, color }) => {
        const active = state[type];
        return (
          <Tooltip key={type} title={active ? `Remove ${label.toLowerCase()}` : label}>
            <IconButton
              size={size}
              color={active ? color : 'default'}
              aria-label={label}
              aria-pressed={active}
              onClick={(event) => {
                event.stopPropagation();
                event.preventDefault();
                toggle(productId, type);
              }}
            >
              {active ? on : off}
            </IconButton>
          </Tooltip>
        );
      })}
    </Stack>
  );
}
