import { Box, Stack, Typography } from '@mui/material';

// Title, optional subtitle and optional actions on the right
export default function PageHeader({ title, subtitle, icon, actions }) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2}
      sx={{ mb: 4, alignItems: { xs: 'flex-start', sm: 'flex-end' }, justifyContent: 'space-between' }}
    >
      <Box>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          {icon && <Box sx={{ color: 'primary.main', display: 'flex', '& svg': { fontSize: 32 } }}>{icon}</Box>}
          <Typography variant="h4" component="h1">
            {title}
          </Typography>
        </Stack>
        {subtitle && (
          <Typography color="text.secondary" sx={{ mt: 1, maxWidth: 720 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ flexShrink: 0 }}>{actions}</Box>}
    </Stack>
  );
}
