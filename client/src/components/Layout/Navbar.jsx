
import { Link } from 'react-router-dom'

function Navbar() {
  return (
    <header className="w-full bg-brand text-white shadow-md">
      <nav
        className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-6 py-3"
        aria-label="Main navigation"
      >
        {/* Brand / Logo */}
        <Link to="/feed" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white font-bold text-brand">
            CvSU
          </div>

          <div>
            <h1 className="text-base font-bold leading-tight">
              CvSU Bacoor
            </h1>
            <p className="text-xs text-white/80">
              Lost and Found Portal
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <div className="flex items-center gap-5 text-sm font-medium">
          <Link
            to="/feed"
            className="transition hover:text-white/70"
          >
            Home
          </Link>

          <Link
            to="/login"
            className="rounded-md border border-white/70 px-4 py-2 transition hover:bg-white hover:text-brand"
          >
            Sign In
          </Link>
        </div>
      </nav>
    </header>
  )
}

export default Navbar
