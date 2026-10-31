
import { NavLink } from 'react-router-dom'

function Sidebar() {
  const menuItems = [
    { name: 'Dashboard', path: '/admin' },
    { name: 'Lost Items', path: '/admin/lost-items' },
    { name: 'Found Items', path: '/admin/found-items' },
    { name: 'User Management', path: '/admin/users' },
    { name: 'Reports', path: '/admin/reports' },
  ]

  return (
    <aside className="flex min-h-screen w-64 flex-col border-r border-line bg-surface">
      
      {/* Sidebar Header */}
      <div className="border-b border-line px-6 py-5">
        <h2 className="text-lg font-bold text-brand">
          Admin Panel
        </h2>
        <p className="mt-1 text-xs text-muted">
          Management Menu
        </p>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 space-y-2 px-4 py-5">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/admin'}
            className={({ isActive }) =>
              `block rounded-md px-4 py-3 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand text-white'
                  : 'text-ink hover:bg-brand-light hover:text-brand'
              }`
            }
          >
            {item.name}
          </NavLink>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t border-line px-6 py-4">
        <p className="text-xs text-muted">
          CvSU Bacoor Lost and Found
        </p>
      </div>

    </aside>
  )
}

export default Sidebar
