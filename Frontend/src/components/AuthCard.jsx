import { Box, Paper, Typography } from '@mui/material';
import EnergySavingsLeaf from '@mui/icons-material/EnergySavingsLeaf';

// Centred card used by the login, sign-up and password reset pages
export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: { xs: 2, sm: 6 } }}>
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 440, p: { xs: 3, sm: 4 } }}>
        <Box sx={{ textAlign: 'center', mb: 3 }}>
          <Box sx={{ display: 'inline-flex', bgcolor: 'primary.main', color: '#fff', borderRadius: 2.5, p: 1, mb: 2 }}>
            <EnergySavingsLeaf />
          </Box>
          <Typography variant="h5" component="h1">
            {title}
          </Typography>
          {subtitle && (
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {children}
        {footer && <Box sx={{ mt: 3, textAlign: 'center' }}>{footer}</Box>}
      </Paper>
    </Box>
  );
}
