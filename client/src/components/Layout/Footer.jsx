
function Footer() {
  return (
    <footer className="w-full border-t border-line bg-surface px-6 py-5">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 sm:flex-row">

        {/* Copyright */}
        <p className="text-center text-xs text-muted sm:text-left">
          © {new Date().getFullYear()} CvSU Bacoor Campus
        </p>

        {/* System Information */}
        <p className="text-xs text-muted">
          Centralized Campus Lost and Found Management System
        </p>

      </div>
    </footer>
  )
}

export default Footer
