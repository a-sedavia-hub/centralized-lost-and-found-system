import { Link, NavLink } from "react-router-dom";

const DEFAULT_LINKS = [{ label: "Home", to: "/feed", end: true }];

function Navbar({
  navLinks = DEFAULT_LINKS,
  onOpenReport,
  reportLabel = "Report Item",
  authLabel = "Sign In",
  authTo = "/login",
  onAuthClick,
  user = null,
  onLogout,
  loggingOut = false,
  className = "",
}) {
  // Format "Full Name (Role)" safely across possible user object shapes
  const displayName =
    user?.full_name ||
    user?.fullName ||
    user?.user_name ||
    [user?.first_name, user?.middle_initial, user?.last_name]
      .filter(Boolean)
      .join(" ") ||
    user?.name ||
    user?.email ||
    "Account";

  const rawRole = user?.role || user?.role_name || user?.user_role || "";
  const displayRole = rawRole ? ` (${rawRole})` : "";

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-brand text-white shadow-md ${className}`}
    >
      <nav
        className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-6 py-3"
        aria-label="Main navigation"
      >
        {/* Brand / Logo */}
        <Link to="/feed" className="flex items-center gap-3 text-white">
          <div className="h-10 w-10 rounded-full bg-white overflow-hidden flex items-center justify-center">
            <img
              src="cvsu.logo.png"
              alt="CvSU Logo"
              className="h-full w-full object-cover scale-125"
            />
          </div>

          <div>
            <h1 className="text-base font-bold leading-tight text-white">
              CvSU Bacoor
            </h1>
            <p className="text-xs text-white/80">Lost and Found Portal</p>
          </div>
        </Link>

        {/* Navigation Links & Actions */}
        <div className="flex items-center gap-5 text-sm font-medium">
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `transition hover:text-white/70 ${
                  isActive
                    ? "font-semibold text-white underline underline-offset-4"
                    : "text-white/90"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}

          {onOpenReport && (
            <button
              type="button"
              onClick={onOpenReport}
              className="text-white/90 transition hover:text-white/70"
            >
              {reportLabel}
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-4">
              <span className="hidden text-sm font-normal text-white/90 sm:inline">
                {displayName}
                {displayRole && (
                  <span className="text-white/80">{displayRole}</span>
                )}
              </span>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  disabled={loggingOut}
                  className="rounded-md border border-white/70 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-white hover:text-brand disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loggingOut ? "Logging out…" : "Logout"}
                </button>
              )}
            </div>
          ) : onAuthClick ? (
            <button
              type="button"
              onClick={onAuthClick}
              className="rounded-md border border-white/70 px-4 py-2 text-white transition hover:bg-white hover:text-brand"
            >
              {authLabel}
            </button>
          ) : (
            authTo && (
              <Link
                to={authTo}
                className="rounded-md border border-white/70 px-4 py-2 text-white transition hover:bg-white hover:text-brand"
              >
                {authLabel}
              </Link>
            )
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;