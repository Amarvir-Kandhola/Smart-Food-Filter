import { useState } from 'react';
import { Box } from '@mui/material';
import Fastfood from '@mui/icons-material/Fastfood';

// Product photo from Open Food Facts, or a placeholder when there isn't one
export default function ProductImage({ src, alt, height = 150, sx }) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;

  return (
    <Box
      sx={{
        height,
        display: 'grid',
        placeItems: 'center',
        bgcolor: showImage ? '#fff' : 'rgba(46, 125, 50, 0.06)',
        color: 'primary.light',
        overflow: 'hidden',
        ...sx,
      }}
    >
      {showImage ? (
        <Box
          component="img"
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(true)}
          sx={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain', p: 1.5 }}
        />
      ) : (
        <Fastfood sx={{ fontSize: height * 0.32, opacity: 0.5 }} aria-hidden />
      )}
    </Box>
  );
}
