import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { isAdminUser } from "../../utils/roles";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import CampusBackground from "../CampusBackground";

function Layout({ children, showSidebar = false }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const navigate = useNavigate();

  const isAdmin = isAdminUser(user);
  // Show sidebar only if user is an admin (and if adminOnlySidebar is true, restrict to admin routes)
  const shouldShowSidebar = showSidebar && isAdmin;

  const handleLogout = async () => {
    if (loggingOut) return; // ignore double clicks
    setLoggingOut(true);
    try {
      navigate("/login", { replace: true });
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <CampusBackground washClass="" photoOpacityClass="opacity-25" />

      <div className="relative z-10 flex min-h-screen flex-col bg-transparent">
        <Navbar
          user={user}
          onLogout={handleLogout}
          loggingOut={loggingOut}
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
    </div>
  );
}

export default Layout;