import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Box, Container, Link, Typography } from '@mui/material';
import Navbar from './Navbar';
import ChatbotWidget from './chatbot/Chatbot';

export default function Layout() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo(0, 0), [pathname]);

  return (
    <>
      <Navbar />
      <Container component="main" maxWidth="xl" sx={{ flexGrow: 1, py: { xs: 3, md: 5 } }}>
        <Outlet />
      </Container>
      <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 3, mt: 4 }}>
        <Container maxWidth="xl">
          <Typography variant="body2" color="text.secondary">
            Smart Food Filter · BSc Computer Science dissertation, Cardiff University · Product data from{' '}
            <Link href="https://world.openfoodfacts.org" target="_blank" rel="noopener" color="inherit">
              Open Food Facts
            </Link>{' '}
            (ODbL)
          </Typography>
        </Container>
      </Box>
      <ChatbotWidget />
    </>
  );
}
