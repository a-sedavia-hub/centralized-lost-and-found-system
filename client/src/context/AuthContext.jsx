import { createContext, useContext, useState } from "react";
import api from "../api/axios.js";

const AuthContext = createContext();
const USER_STORAGE_KEY = "cvsu_lf_user";

function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(getStoredUser);
  const [loading, setLoading] = useState(false);

  const setUser = (nextUser) => {
    setUserState(nextUser);
    try {
      if (nextUser) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  // Login function
  const login = async (credentials) => {
    setLoading(true);
    try {
      const response = await api.post("/auth/login", credentials);
      const payload = response.data;
      const loggedInUser =
        payload?.user ||
        payload?.data?.user ||
        (payload?.id || payload?.email || payload?.full_name || payload?.name
          ? payload
          : null);

      setUser(loggedInUser);
      return payload;
    } finally {
      setLoading(false);
    }
  };

  // Register function
  const register = async (userData) => {
    setLoading(true);
    try {
      const response = await api.post("/auth/register", userData);
      return response.data;
    } finally {
      setLoading(false);
    }
  };

  // Forgot password: asks the backend to email a reset link/code.
  // The pages track their own "submitting" state, so this skips the shared loading flag.
  const forgotPassword = async (email) => {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  };

  // Reset password: sends the token/code from the email plus the new password.
  const resetPassword = async ({ token, password }) => {
    const response = await api.post("/auth/reset-password", {
      token,
      password,
    });
    return response.data;
  };

  // Logout function
  const logout = async () => {
    setLoading(true);
    try {
      await api.post("/auth/logout");
    } catch {
      // Still clear client session even if backend logout endpoint fails or is missing
    } finally {
      setUser(null);
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook
export function useAuth() {
  return useContext(AuthContext);
}
