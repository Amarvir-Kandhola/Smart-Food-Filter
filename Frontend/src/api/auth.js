import { createContext, useState, useEffect } from "react";
import axios from "axios";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [token, setToken] = useState(localStorage.getItem("token") || null);

    // Backend API base URL
    const API_URL = "http://localhost:8000/api/v1/auth";

    // Function to log in user
    const login = async (username, password) => {
        try {
            const response = await axios.post(`${API_URL}/login/`, { username, password });
            const { access_token } = response.data;

            // Save token in state and localStorage
            setToken(access_token);
            localStorage.setItem("token", access_token);

            // Decode token to extract username (or fetch user data from backend if needed)
            setUser({ username });  

            return true; // Indicate successful login
        } catch (error) {
            console.error("Login failed:", error.response?.data?.detail || error.message);
            return false;
        }
    };

    // Function to log out user
    const logout = async () => {
        if (!token) return;

        try {
            await axios.post(
                `${API_URL}/logout/`, 
                {}, 
                { headers: { Authorization: `Bearer ${token}` } }
            );
        } catch (error) {
            console.error("Logout failed:", error.response?.data?.detail || error.message);
        }

        // Clear token and user data
        setToken(null);
        setUser(null);
        localStorage.removeItem("token");
    };

    // Auto-login if token exists
    useEffect(() => {
        if (token) {
            // Ideally, validate token or fetch user data
            setUser({ username: "Placeholder" }); // Replace with actual user data if needed
        }
    }, [token]);

    return (
        <AuthContext.Provider value={{ user, login, logout, requestPasswordReset }}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthContext;
