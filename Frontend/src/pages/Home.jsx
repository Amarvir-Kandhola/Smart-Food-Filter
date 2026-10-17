import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Card, CardActionArea, CardContent, Chip, Grid, Stack, Typography } from '@mui/material';
import AutoAwesome from '@mui/icons-material/AutoAwesome';
import Chat from '@mui/icons-material/Chat';
import FactCheck from '@mui/icons-material/FactCheck';
import ManageSearch from '@mui/icons-material/ManageSearch';
import QrCodeScanner from '@mui/icons-material/QrCodeScanner';
import TravelExplore from '@mui/icons-material/TravelExplore';
import { useAuth } from '../context/contexts';
import foodImage from '../assets/images/Foods.jpg';

const FEATURES = [
  {
    icon: <ManageSearch />,
    title: 'Search millions of products',
    text: 'Find foods by name, barcode, ingredient or allergen, using Open Food Facts data.',
    to: '/search',
  },
  {
    icon: <QrCodeScanner />,
    title: 'Scan a barcode',
    text: 'Upload a photo of a barcode and jump straight to the product.',
    to: '/scan-barcode',
  },
  {
    icon: <FactCheck />,
    title: 'Check suitability',
    text: 'See at a glance whether a product breaks your diet, allergies or dislikes.',
    to: '/check-food',
    member: true,
  },
  {
    icon: <AutoAwesome />,
    title: 'Personal recommendations',
    text: 'Five recommenders, from content-based filtering to an SVD model, all filtered for your diet.',
    to: '/preferences-recommendations',
    member: true,
  },
  {
    icon: <TravelExplore />,
    title: 'Find similar foods',
    text: 'Pick a product and discover alternatives with similar ingredients.',
    to: '/find-similar',
  },
  {
    icon: <Chat />,
    title: 'Ask SmartFoodBot',
    text: 'A local AI assistant that explains how to use the site. Open it from the chat button.',
  },
];

function FeatureCard({ feature, locked }) {
  const content = (
    <CardContent sx={{ p: 3 }}>
      <Box sx={{ display: 'inline-flex', p: 1.25, borderRadius: 2.5, bgcolor: 'rgba(46, 125, 50, 0.1)', color: 'primary.main', mb: 2 }}>
        {feature.icon}
      </Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 0.75 }}>
        <Typography variant="h6">{feature.title}</Typography>
        {locked && <Chip label="Log in" size="small" />}
      </Stack>
      <Typography color="text.secondary">{feature.text}</Typography>
    </CardContent>
  );

  return (
    <Card sx={{ height: '100%', transition: 'box-shadow 0.2s', '&:hover': { boxShadow: feature.to ? '0 8px 24px rgba(31,42,31,0.08)' : 'none' } }}>
      {feature.to ? (
        <CardActionArea component={RouterLink} to={locked ? '/login' : feature.to} sx={{ height: '100%', alignItems: 'flex-start' }}>
          {content}
        </CardActionArea>
      ) : (
        content
      )}
    </Card>
  );
}

export default function Home() {
  const { isAuthenticated, user } = useAuth();

  return (
    <>
      <Grid container spacing={{ xs: 4, md: 6 }} sx={{ alignItems: 'center', py: { xs: 2, md: 6 } }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Chip label="Personalised dietary system" color="secondary" variant="outlined" sx={{ mb: 2 }} />
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: '2.4rem', md: '3.4rem' }, lineHeight: 1.1 }}>
            {isAuthenticated ? `Welcome back, ${user.username}.` : 'Food that fits your diet.'}
          </Typography>
          <Typography variant="h6" component="p" color="text.secondary" sx={{ mt: 2, fontWeight: 400, maxWidth: 520 }}>
            Smart Food Filter checks products against your dietary restrictions, allergens and disliked ingredients, then
            recommends foods you&apos;ll actually want to eat.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 4 }}>
            {isAuthenticated ? (
              <>
                <Button variant="contained" size="large" component={RouterLink} to="/preferences-recommendations">
                  See my recommendations
                </Button>
                <Button variant="outlined" size="large" component={RouterLink} to="/check-food">
                  Check a food
                </Button>
              </>
            ) : (
              <>
                <Button variant="contained" size="large" component={RouterLink} to="/register">
                  Create a free account
                </Button>
                <Button variant="outlined" size="large" component={RouterLink} to="/browse">
                  Browse foods
                </Button>
              </>
            )}
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Box
            component="img"
            src={foodImage}
            alt="A selection of healthy food"
            sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', borderRadius: 4, boxShadow: '0 20px 50px rgba(31,42,31,0.18)' }}
          />
        </Grid>
      </Grid>

      <Typography variant="h4" component="h2" sx={{ mt: { xs: 6, md: 8 }, mb: 3 }}>
        What you can do
      </Typography>
      <Grid container spacing={3}>
        {FEATURES.map((feature) => (
          <Grid key={feature.title} size={{ xs: 12, sm: 6, md: 4 }}>
            <FeatureCard feature={feature} locked={feature.member && !isAuthenticated} />
          </Grid>
        ))}
      </Grid>
    </>
  );
}
