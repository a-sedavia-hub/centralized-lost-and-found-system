// Helpers for reading a user's role. The backend returns "user_role" ("Student",
// "Instructor/Faculty" or "Admin"); older code used "role" or "role_name", so all are accepted.

export function getUserRole(user) {
  return user?.user_role || user?.role || user?.role_name || "";
}

// True if the user's role is one of `roles` (case-insensitive)
export function hasRole(user, roles = []) {
  const role = getUserRole(user).toLowerCase();
  return roles.some((allowed) => allowed.toLowerCase() === role);
}

export const isAdminUser = (user) => hasRole(user, ["Admin"]);