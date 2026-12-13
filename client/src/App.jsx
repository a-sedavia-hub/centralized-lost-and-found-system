import "./App.css";

import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Feed from "./pages/Feed";
import AdminDashboard from "./pages/AdminDashboard";
import ManageItems from "./pages/ManageItems";
import ClaimRequests from "./pages/ClaimRequests";
import HomePage from "./pages/HomePage";

import Layout from "./components/Layout/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      {/* Landing page*/}
      <Route path="/" element={<HomePage/>}/>

      {/* Authentication Pages */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Main Application Pages (must be logged in) */}
      <Route
        path="/feed"
        element={
          <ProtectedRoute>
            <Layout showSidebar={false}>
              <Feed />
            </Layout>
          </ProtectedRoute>
        }
      />

      {/* Admin pages (Admin role only) */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly>
            <Layout showSidebar={true} />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="items" element={<ManageItems />} />
        <Route path="claims" element={<ClaimRequests />} />
        <Route path="home" element={<HomePage />} />
      </Route>

      {/* 404 Page */}
      <Route path="*" element={<h1>404 - Page Not Found</h1>} />
    </Routes>
  );
}
