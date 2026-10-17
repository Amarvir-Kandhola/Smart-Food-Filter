import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);
export const NotificationContext = createContext(() => {});
export const InteractionsContext = createContext(null);

// { user, token, ready, isAuthenticated, login, register, logout, clearSession }
export const useAuth = () => useContext(AuthContext);

// notify(message, severity = 'success')
export const useNotify = () => useContext(NotificationContext);

// { stateFor(productId), toggle(product, type), recordView(productId), refresh() }
export const useInteractions = () => useContext(InteractionsContext);
