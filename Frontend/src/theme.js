import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#2e7d32', // Rich forest green - better contrast with orange
      contrastText: '#ffffff', // White text on green
    },
    secondary: {
      main: '#ffa726', // Softer, more elegant orange for accents
      contrastText: '#000000',
    },
    background: {
      default: '#ff9900', // Bold orange background 
      paper: '#fffdf6',   // Warm off-white for softer card surfaces
    },
    text: {
      primary: '#1b1b1b', // Almost black for clarity on bright backgrounds
      secondary: '#555555', // Subtle grey for descriptions, etc.
    },
    error: {
      main: '#e53935',
    },
    warning: {
      main: '#fb8c00',
    },
    info: {
      main: '#0288d1',
    },
    success: {
      main: '#43a047',
    },
  },
  typography: {
    fontFamily: 'Roboto, Arial, sans-serif',
    h1: {
      fontWeight: 700,
      fontSize: '2.4rem',
    },
    h4: {
      fontWeight: 600,
    },
    button: {
      textTransform: 'none',
      fontWeight: 'bold',
      fontSize: '0.95rem',
    },
  },
  components: {
    MuiAppBar: {
      styleOverrides: {
        colorPrimary: {
          backgroundColor: '#2e7d32', // Deep green navbar
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '6px 16px',
        },
        containedPrimary: {
          '&:hover': {
            backgroundColor: '#27632a', // Slightly darker hover
          },
        },
        outlinedPrimary: {
          color: '#2e7d32',
          borderColor: '#a5d6a7', // Softer green
          '&:hover': {
            backgroundColor: 'rgba(46, 125, 50, 0.08)', // subtle green tint
            borderColor: '#81c784',
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          padding: '1rem',
        },
      },
    },
  },
});

export default theme;
