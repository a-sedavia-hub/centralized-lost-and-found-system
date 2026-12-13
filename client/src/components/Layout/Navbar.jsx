import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import api from "../../api/axios";
import { isAdminUser } from "../../utils/roles";

const DEFAULT_LINKS = [];

function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function NotificationMenu({ user }) {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const menuRef = useRef(null);

  const isAdmin = isAdminUser(user);

  const fetchNotifications = useCallback(async () => {
    if (!user || isAdmin) return;
    setLoading(true);
    try {
      const { data } = await api.get("/notifications");
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(list);
      setUnreadCount(
        typeof data?.unreadCount === "number"
          ? data.unreadCount
          : list.filter((item) => !item.is_read).length,
      );
    } catch {
      // keep existing UI state if polling/fetch fails
    } finally {
      setLoading(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (!user || isAdmin) {
      setNotifications([]);
      setUnreadCount(0);
      setOpen(false);
      return;
    }

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [user, isAdmin, fetchNotifications]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  if (!user || isAdmin) return null;

  const handleToggleOpen = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      fetchNotifications();
    }
  };

  const handleMarkOneRead = async (notif) => {
    if (notif.is_read) return;

    setNotifications((prev) =>
      prev.map((item) =>
        item.notification_id === notif.notification_id
          ? { ...item, is_read: true }
          : item,
      ),
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      await api.patch(`/notifications/${notif.notification_id}/read`);
    } catch {
      fetchNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;

    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })));
    setUnreadCount(0);

    try {
      await api.patch("/notifications/read-all");
    } catch {
      fetchNotifications();
    }
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-md border border-white/70 text-white transition hover:bg-white/15"
      >
        <BellIcon />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 mt-2 w-80 overflow-hidden rounded-lg border border-line bg-surface text-ink shadow-xl sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-sm font-bold text-ink">Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-semibold text-brand hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-line">
            {loading && notifications.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted">
                Loading notifications…
              </p>
            ) : notifications.length === 0 ? (
              <p className="p-6 text-center text-xs text-muted">
                No notifications yet.
              </p>
            ) : (
              notifications.map((notif) => (
                <button
                  key={notif.notification_id}
                  type="button"
                  onClick={() => handleMarkOneRead(notif)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-page ${
                    notif.is_read ? "bg-surface" : "bg-brand/5"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      notif.is_read ? "bg-transparent" : "bg-brand"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs leading-relaxed ${
                        notif.is_read
                          ? "font-normal text-muted"
                          : "font-semibold text-ink"
                      }`}
                    >
                      {notif.notification_message}
                    </p>
                    {notif.date_created && (
                      <p className="mt-1 text-[11px] text-muted">
                        {new Date(notif.date_created).toLocaleString()}
                      </p>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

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
          <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-white">
            <img
              src="/cvsu.logo.png"
              alt="CvSU Logo"
              className="h-full w-full scale-125 object-cover"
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

              <NotificationMenu user={user} />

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