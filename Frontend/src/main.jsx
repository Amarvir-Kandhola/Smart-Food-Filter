import React from 'react';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import ReactDOM from 'react-dom/client';

// Main Application Entry Point

// Create root ReactDOM container
const root = ReactDOM.createRoot(document.getElementById('root'));

// Render the application
root.render(
  // StrictMode enables additional React development checks
  <React.StrictMode>
    {/* Material-UI Theme Provider wraps the entire app */}
    <ThemeProvider theme={theme}>
      {/* CssBaseline provides consistent default styles */}
      <CssBaseline />
      {/* Main application component */}
      <App />
    </ThemeProvider>
  </React.StrictMode>
);