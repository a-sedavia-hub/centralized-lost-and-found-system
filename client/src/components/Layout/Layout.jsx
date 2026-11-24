import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";

function Layout({ children, showSidebar = false }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const roleValue = user?.user_role ?? user?.role ?? "";
  const isAdmin = roleValue.toLowerCase() === "admin";
  // Show sidebar only if user is an admin (and if adminOnlySidebar is true, restrict to admin routes)
  const shouldShowSidebar = showSidebar && isAdmin;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col bg-page">
      <Navbar
        user={user}
        onLogout={handleLogout}
        onToggleSidebar={
          shouldShowSidebar ? () => setSidebarOpen((prev) => !prev) : undefined
        }
      />

      <div
        className={`flex flex-1 flex-col ${shouldShowSidebar ? "pl-64" : ""}`}
      >
        {shouldShowSidebar && (
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          {children || <Outlet />}
        </main>
      </div>

      {!shouldShowSidebar && <Footer />}
    </div>
  );
}

export default Layout;
