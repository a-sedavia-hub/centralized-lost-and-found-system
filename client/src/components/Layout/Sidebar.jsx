import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { getPendingClaimsCount } from "../../services/adminApi";


const DEFAULT_ADMIN_ITEMS = [
  { name: "Dashboard", path: "/admin" },
  { name: "Manage Items", path: "/admin/items" },
  { name: "Claim Requests", path: "/admin/claims", showPendingBadge: true },
  { name: "Claims", path: "/admin/claims" },
];

function Sidebar({ items = DEFAULT_ADMIN_ITEMS, isOpen = false, onClose }) {
  const [pendingClaims, setPendingClaims] = useState(0);

  // Load the pending count once, and again whenever a claim is approved/rejected.
  useEffect(() => {
    let cancelled = false;
    const load = () =>
      getPendingClaimsCount()
        .then((n) => {
          if (!cancelled) setPendingClaims(n);
        })
        .catch(() => {});

    load();
    window.addEventListener("claims:changed", load);
    return () => {
      cancelled = true;
      window.removeEventListener("claims:changed", load);
    };
  }, []);

  return (
    <aside className="fixed bottom-0 left-0 top-16 z-30 flex w-64 flex-col border-r border-line bg-surface">
      {/* Sidebar Header */}
      <div className="border-b border-line px-6 py-5">
        <h2 className="text-lg font-bold text-brand">Admin Panel</h2>
        <p className="mt-1 text-xs text-muted">Management Menu</p>
      </div>

      {/* Navigation Menu */}
      <nav
        className="flex-1 space-y-2 overflow-y-auto px-4 py-5"
        aria-label="Admin navigation"
      >
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/admin"}
            className={({ isActive }) =>
              `flex items-center justify-between rounded-md px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? "bg-brand text-white"
                  : "text-ink hover:bg-brand-light hover:text-brand"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span>{item.name}</span>
                {item.showPendingBadge && pendingClaims > 0 && (
                  <span
                    className={`min-w-5 rounded-full px-1.5 text-center text-xs font-bold leading-5 ${
                      isActive ? "bg-white text-brand" : "bg-brand text-white"
                    }`}
                    aria-label={`${pendingClaims} pending claims`}
                  >
                    {pendingClaims}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
