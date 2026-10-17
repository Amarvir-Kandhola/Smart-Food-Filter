import { useCallback, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';
import { NotificationContext } from './contexts';

// One app-wide snackbar instead of one per card
export function NotificationProvider({ children }) {
  const [notification, setNotification] = useState(null);

  const notify = useCallback((message, severity = 'success') => {
    setNotification({ message, severity, key: Date.now() });
  }, []);

  const close = (_, reason) => {
    if (reason !== 'clickaway') setNotification(null);
  };

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      <Snackbar
        key={notification?.key}
        open={Boolean(notification)}
        autoHideDuration={3500}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        {notification ? (
          <Alert severity={notification.severity} variant="filled" onClose={close} sx={{ width: '100%' }}>
            {notification.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </NotificationContext.Provider>
  );
}
