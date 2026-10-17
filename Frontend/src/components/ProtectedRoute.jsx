import { useContext } from "react";
import { Navigate } from "react-router-dom";
import AuthContext from "../context/AuthContext";

const ProtectedRoute = ({ children }) => {
  // Retrieves the authentication token from the context
  const { token } = useContext(AuthContext);

  // If a valid token is found, render the provided children
  // Otherwise, redirect to the login page
  return token ? children : <Navigate to="/login" />;
};

export default ProtectedRoute;
