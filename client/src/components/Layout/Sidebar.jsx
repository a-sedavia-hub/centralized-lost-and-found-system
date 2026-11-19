import { NavLink } from "react-router-dom";

const DEFAULT_ADMIN_ITEMS = [
  { name: "Dashboard", path: "/admin" },
  { name: "Lost Items", path: "/admin/lost-items" },
  { name: "Found Items", path: "/admin/found-items" },
  { name: "User Management", path: "/admin/users" },
  { name: "Reports", path: "/admin/reports" },
];

function Sidebar({ items = DEFAULT_ADMIN_ITEMS, isOpen = false, onClose }) {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-surface transition-transform duration-200 md:static md:min-h-full md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-brand">Admin Panel</h2>
            <p className="mt-1 text-xs text-muted">Management Menu</p>
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="rounded-md px-2 py-1 text-sm font-semibold text-muted hover:bg-gray-100 hover:text-ink md:hidden"
            >
              ✕
            </button>
          )}
        </div>

        {/* Navigation Menu */}
        <nav
          className="flex-1 space-y-2 px-4 py-5"
          aria-label="Admin navigation"
        >
          {items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              onClick={onClose}
              className={({ isActive }) =>
                `block rounded-md px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-brand text-white"
                    : "text-ink hover:bg-brand-light hover:text-brand"
                }`
              }
            >
              {item.name}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="border-t border-line px-6 py-4">
          <p className="text-xs text-muted">CvSU Bacoor Lost and Found</p>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
