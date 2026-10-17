import { Box, Tooltip } from '@mui/material';
import { NUTRISCORE_COLORS } from '../theme';

// The A–E strip with the product's grade enlarged, like on packaging
export default function NutriScoreBadge({ grade, size = 'small' }) {
  if (!grade || !NUTRISCORE_COLORS[grade]) return null;
  const cell = size === 'small' ? 18 : 28;

  return (
    <Tooltip title={`Nutri-Score ${grade.toUpperCase()}`}>
      <Box
        role="img"
        aria-label={`Nutri-Score ${grade.toUpperCase()}`}
        sx={{ display: 'inline-flex', alignItems: 'center', borderRadius: 1, overflow: 'visible' }}
      >
        {Object.entries(NUTRISCORE_COLORS).map(([letter, color], index, all) => {
          const active = letter === grade;
          return (
            <Box
              key={letter}
              sx={{
                width: active ? cell * 1.35 : cell,
                height: active ? cell * 1.35 : cell,
                bgcolor: color,
                color: letter === 'c' ? '#3b3b00' : '#fff',
                opacity: active ? 1 : 0.35,
                display: 'grid',
                placeItems: 'center',
                fontSize: active ? cell * 0.75 : cell * 0.55,
                fontWeight: 800,
                borderRadius: active ? '50%' : 0,
                borderTopLeftRadius: index === 0 && !active ? 6 : undefined,
                borderBottomLeftRadius: index === 0 && !active ? 6 : undefined,
                borderTopRightRadius: index === all.length - 1 && !active ? 6 : undefined,
                borderBottomRightRadius: index === all.length - 1 && !active ? 6 : undefined,
                boxShadow: active ? '0 0 0 2px #fff' : 'none',
                zIndex: active ? 1 : 0,
                mx: active ? -0.25 : 0,
              }}
            >
              {letter.toUpperCase()}
            </Box>
          );
        })}
      </Box>
    </Tooltip>
  );
}
