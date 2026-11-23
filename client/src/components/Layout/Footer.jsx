function Footer() {
  return (
    <footer className="border-t border-line bg-surface px-6 py-4 text-xs text-muted">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 sm:flex-row">
        <span>
          © {new Date().getFullYear()} DREI - Digital Retrieval and Exchange
          Interface
        </span>
        <span>Centralized Campus Lost and Found Management System</span>
      </div>
    </footer>
  );
}

export default Footer;
