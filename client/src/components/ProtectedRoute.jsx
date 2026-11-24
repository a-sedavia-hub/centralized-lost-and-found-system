import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Guards a route.
 *   <ProtectedRoute>                 -> must be logged in
 *   <ProtectedRoute adminOnly>       -> must be logged in AND user_role === "Admin"
 * Students who open an admin URL are sent back to /feed.
 */
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Still checking the session cookie (page refresh) -> don't redirect yet
  if (loading) {
    return <p className="p-6 text-sm text-muted">Loading…</p>;
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (adminOnly && user.user_role !== "Admin") {
    return <Navigate to="/feed" replace />;
  }

  return children;
}