import "./App.css";

import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Feed from "./pages/Feed";
import AdminDashboard from "./pages/AdminDashboard";
import ManageItems from "./pages/ManageItems";
import ClaimRequests from "./pages/ClaimRequests";

import Layout from "./components/Layout/Layout";

export default function App() {
  return (
    <Routes>
      {/* Redirect homepage to Login */}
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Authentication Pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Main Application Pages */}
      <Route
        path="/feed"
        element={
          <Layout showSidebar={false}>
            <Feed />
          </Layout>
        }
      />

      <Route path="/admin" element={<Layout showSidebar={true} />}>
        <Route index element={<AdminDashboard />} />
        <Route path="items" element={<ManageItems />} />
        <Route path="claims" element={<ClaimRequests />} />
      </Route>

      {/* 404 Page */}
      <Route path="*" element={<h1>404 - Page Not Found</h1>} />
    </Routes>
  );
}
