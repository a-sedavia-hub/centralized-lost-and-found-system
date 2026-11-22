// Middleware to check if the user is logged in and has the appropriate role
// This middleware can be used in routes that require authentication and role-based access control for future use.

const isLoggedIn = (req, res, next) => {
  if (req.session && req.session.user_id) {
    return next(); // User is authenticated, proceed to the route
  }
  return res.status(401).json({ message: "Unauthorized: Please log in first" });
};

// Check if the logged-in user is an Admin Role
const isAdmin = (req, res, next) => {
  if (!req.session || !req.session.user_id) {
    return res
      .status(401)
      .json({ message: "Unauthorized: Please log in first" });
  }

  const role = String(req.session.user_role || "").toLowerCase();
  if (role === "admin") {
    return next(); // User is an Admin, proceed to the route
  }
  return res.status(403).json({ message: "Forbidden: Admin access required" });
};

module.exports = { isLoggedIn, isAdmin };
