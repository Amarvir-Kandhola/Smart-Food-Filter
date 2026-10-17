import { createContext, useState, useEffect } from "react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";

// Create authentication context
const AuthContext = createContext();
// Base API URL for authentication endpoints
const API_BASE_URL = "http://localhost:8000";

export const AuthProvider = ({ children }) => {
  // State for user data with localStorage persistence
  const [user, setUser] = useState(() => {
    const storedUser = localStorage.getItem("user");
    return storedUser ? JSON.parse(storedUser) : null;
  });

   // State for authentication token with localStorage persistence
  const [token, setToken] = useState(localStorage.getItem("token") || null);

  // Effect to fetch user data when token changes
  useEffect(() => {
    if (token) {
      const decoded = jwtDecode(token);
      const username = decoded.sub;

      // Fetch user details using the token
      axios.get(`${API_BASE_URL}/api/v1/users/by-username/${username}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      .then(response => {
        setUser(response.data);
        localStorage.setItem("user", JSON.stringify(response.data));
      })
      .catch(error => {
        console.error("Failed to fetch user:", error);
      });
    }
  }, [token]);


  // Register a new user and automatically log them in
  const register = async (username, password) => {
    try {
      // First register the user
      await axios.post(`${API_BASE_URL}/api/v1/auth/signup/`, {
        username,
        password
      });

      // Then automatically log them in
      const loginResponse = await axios.post(
        `${API_BASE_URL}/api/v1/auth/login/`,
        { username, password }
      );

      const { access_token, user: userData } = loginResponse.data;
      
      // Update state and localStorage
      setToken(access_token);
      localStorage.setItem("token", access_token);
      setUser(userData);
      localStorage.setItem("user", JSON.stringify(userData));

      return { success: true };
    } catch (error) {
      console.error("Registration failed:", error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.detail || "Registration failed"
      };
    }
  };

  // Login an existing user
  const login = async (username, password) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/auth/login/`,
        { username, password }
      );

      const { access_token, user: userData } = response.data;
      
      // Update state and localStorage
      setToken(access_token);
      localStorage.setItem("token", access_token);
      setUser(userData);
      localStorage.setItem("user", JSON.stringify(userData));

      return { success: true };
    } catch (error) {
      console.error("Login failed:", error.response?.data || error.message);
      return {
        success: false,
        message: error.response?.data?.detail || "Login failed"
      };
    }
  };

  // Logout the current user
  const logout = async () => {
    try {
      if (token) {
        // Notify backend of logout
        await axios.post(
          `${API_BASE_URL}/api/v1/auth/logout/`,
          null,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // Clear state and localStorage regardless of backend success
      setUser(null);
      setToken(null);
      localStorage.removeItem("token");
      localStorage.removeItem("user");
    }
  };


  // Request a password reset token
  const requestPasswordReset = async (username) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/auth/reset-password/`,
        { username }
      );
      return { success: true, token: response.data.reset_token };
    } catch (error) {
      console.error("Password reset request failed:", error);
      return {
        success: false,
        message: error.response?.data?.detail || "Password reset request failed"
      };
    }
  };
  

  // Confirm password reset with token and new password
  const confirmPasswordReset = async (token, newPassword) => {
    try {
      await axios.post(
        `${API_BASE_URL}/api/v1/auth/reset-password/confirm/`,
        { token, new_password: newPassword }
      );
      return { success: true };
    } catch (error) {
      console.error("Password reset failed:", error);
      return {
        success: false,
        message: error.response?.data?.detail || "Password reset failed"
      };
    }
  };

  // Fetch user's details
  const fetchUserDetails = async (userId) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/v1/users/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return { success: true, data: response.data };
    } catch (error) {
      console.error("Failed to fetch user details:", error);
      return {
        success: false,
        message: error.response?.data?.detail || "Failed to fetch user details"
      };
    }
  };
  
  // Fetch user's preferences
  const fetchUserPreferences = async (userId) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/v1/users/${userId}/preferences`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return { success: true, data: response.data };
    } catch (error) {
      console.error("Failed to fetch user preferences:", error);
      return {
        success: false,
        message: error.response?.data?.detail || "Failed to fetch preferences"
      };
    }
  };
  
  // Update user's preferences
  const updateUserPreferences = async (userId, preferences) => {
    try {
      const response = await axios.put(
        `${API_BASE_URL}/api/v1/users/${userId}/preferences`,
        preferences,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return { success: true, data: response.data };
    } catch (error) {
      console.error("Failed to update preferences:", error);
      return {
        success: false,
        message: error.response?.data?.detail || "Failed to update preferences"
      };
    }
  };
  
  // Delete the user's account
  const deleteUser = async (userId) => {
    try {
      await axios.delete(
        `${API_BASE_URL}/api/v1/users/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      // Log out after account deletion
      await logout();
      return { success: true };
    } catch (error) {
      console.error("Failed to delete user:", error);
      return {
        success: false,
        message: error.response?.data?.detail || "Failed to delete account"
      };
    }
  };
  

  // Fetch user's interactions
  const fetchUserInteractions = async (userId) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/v1/interactions/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return { success: true, data: response.data };
    } catch (error) {
      console.error("Failed to fetch user interactions:", error);
      return {
        success: false,
        message: error.response?.data?.detail || "Failed to fetch interactions"
      };
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      login,
      logout,
      register,
      requestPasswordReset,
      confirmPasswordReset,
      fetchUserDetails,
      fetchUserPreferences,
      updateUserPreferences,
      deleteUser,
      fetchUserInteractions,
      isAuthenticated: !!token // Boolean indicating if user is authenticated
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;