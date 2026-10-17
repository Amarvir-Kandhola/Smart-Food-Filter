import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Avatar,
  Box,
  Button,
  Container,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  ListSubheader,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
} from '@mui/material';
import EnergySavingsLeaf from '@mui/icons-material/EnergySavingsLeaf';
import MenuIcon from '@mui/icons-material/Menu';
import { useAuth } from '../context/contexts';
import { ACCOUNT_LINKS, FOOD_LINKS, MEMBER_LINKS, SYSTEM_LINK, isActive } from './navigation';

function Brand() {
  return (
    <Box
      component={RouterLink}
      to="/"
      sx={{ display: 'flex', alignItems: 'center', gap: 1, color: 'text.primary', textDecoration: 'none', mr: 3 }}
    >
      <Box sx={{ bgcolor: 'primary.main', color: '#fff', borderRadius: 2, p: 0.75, display: 'flex' }}>
        <EnergySavingsLeaf fontSize="small" />
      </Box>
      <Typography variant="h6" component="span" sx={{ fontWeight: 800, letterSpacing: '-0.02em', whiteSpace: 'nowrap' }}>
        Smart Food Filter
      </Typography>
    </Box>
  );
}

function NavButton({ link, pathname }) {
  const active = isActive(link, pathname);
  return (
    <Button
      component={RouterLink}
      to={link.to}
      color={active ? 'primary' : 'inherit'}
      sx={{
        fontWeight: active ? 700 : 500,
        bgcolor: active ? 'rgba(46, 125, 50, 0.08)' : 'transparent',
        whiteSpace: 'nowrap',
      }}
    >
      {link.label}
    </Button>
  );
}

function MobileDrawer({ open, onClose, pathname, isAuthenticated, onLogout }) {
  const section = (title, links) => (
    <List subheader={<ListSubheader disableSticky>{title}</ListSubheader>} dense>
      {links.map((link) => (
        <ListItemButton
          key={link.to}
          component={RouterLink}
          to={link.to}
          selected={isActive(link, pathname)}
          onClick={onClose}
        >
          <ListItemText primary={link.label} />
        </ListItemButton>
      ))}
    </List>
  );

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 280 }} role="navigation">
        {section('Foods', FOOD_LINKS)}
        {isAuthenticated && section('For you', MEMBER_LINKS)}
        {isAuthenticated && section('Account', ACCOUNT_LINKS)}
        {section('More', [SYSTEM_LINK])}
        <Divider />
        <Box sx={{ p: 2, display: 'flex', gap: 1 }}>
          {isAuthenticated ? (
            <Button fullWidth variant="outlined" onClick={onLogout}>
              Log out
            </Button>
          ) : (
            <>
              <Button fullWidth variant="outlined" component={RouterLink} to="/login" onClick={onClose}>
                Log in
              </Button>
              <Button fullWidth variant="contained" component={RouterLink} to="/register" onClick={onClose}>
                Sign up
              </Button>
            </>
          )}
        </Box>
      </Box>
    </Drawer>
  );
}

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [accountAnchor, setAccountAnchor] = useState(null);

  const handleLogout = async () => {
    setAccountAnchor(null);
    setDrawerOpen(false);
    await logout();
    navigate('/');
  };

  const links = isAuthenticated ? [...FOOD_LINKS, ...MEMBER_LINKS] : FOOD_LINKS;

  return (
    <AppBar position="sticky">
      <Container maxWidth="xl">
        <Toolbar disableGutters sx={{ gap: 0.5 }}>
          <Brand />

          <Box sx={{ display: { xs: 'none', lg: 'flex' }, gap: 0.5, flexGrow: 1 }}>
            {links.map((link) => (
              <NavButton key={link.to} link={link} pathname={pathname} />
            ))}
          </Box>
          <Box sx={{ flexGrow: 1, display: { lg: 'none' } }} />

          <Box sx={{ display: { xs: 'none', lg: 'flex' }, alignItems: 'center', gap: 1 }}>
            <NavButton link={SYSTEM_LINK} pathname={pathname} />
            {isAuthenticated ? (
              <>
                <Button
                  color="inherit"
                  onClick={(event) => setAccountAnchor(event.currentTarget)}
                  startIcon={
                    <Avatar sx={{ width: 28, height: 28, bgcolor: 'secondary.main', fontSize: 14 }}>
                      {user?.username?.[0]?.toUpperCase()}
                    </Avatar>
                  }
                  aria-haspopup="menu"
                  aria-controls={accountAnchor ? 'account-menu' : undefined}
                >
                  {user?.username}
                </Button>
                <Menu
                  id="account-menu"
                  anchorEl={accountAnchor}
                  open={Boolean(accountAnchor)}
                  onClose={() => setAccountAnchor(null)}
                  anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                  transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                >
                  {ACCOUNT_LINKS.map((link) => (
                    <MenuItem key={link.to} component={RouterLink} to={link.to} onClick={() => setAccountAnchor(null)}>
                      {link.label}
                    </MenuItem>
                  ))}
                  <Divider />
                  <MenuItem onClick={handleLogout}>Log out</MenuItem>
                </Menu>
              </>
            ) : (
              <>
                <Button color="inherit" component={RouterLink} to="/login">
                  Log in
                </Button>
                <Button variant="contained" component={RouterLink} to="/register">
                  Sign up
                </Button>
              </>
            )}
          </Box>

          <IconButton
            sx={{ display: { lg: 'none' } }}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            edge="end"
          >
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </Container>
      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        pathname={pathname}
        isAuthenticated={isAuthenticated}
        onLogout={handleLogout}
      />
    </AppBar>
  );
}
