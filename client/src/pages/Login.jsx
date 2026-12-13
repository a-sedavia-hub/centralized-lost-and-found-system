import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Alert from "../components/Alert";
import AuthLayout, { Field } from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import { isAdminUser } from "../utils/roles";
import { usePageTitle } from "../components/hooks/usePageTitle";

const EMPTY_ALERT = { type: "", message: "" };

export default function Login() {
  usePageTitle("Login | DREI"); // Page title
  
  const navigate = useNavigate();
  const location = useLocation();

  // Coming from the Register page: show a notice and pre-fill the email
  const justRegistered = Boolean(location.state?.registered);
  const justReset = Boolean(location.state?.passwordReset);
  const [form, setForm] = useState({
    email: location.state?.email || "",
    password: "",
    rememberMe: false,
  });
  const [alert, setAlert] = useState(
    justRegistered
      ? {
          type: "success",
          message: "Account created! Please log in with your new account.",
        }
      : justReset
        ? {
            type: "success",
            message: "Password updated! Log in with your new password.",
          }
        : EMPTY_ALERT,
  );

  const [redirecting, setRedirecting] = useState(false);
  const { login, loading } = useAuth();
  const redirectTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const clearAlert = () => {
    if (alert.message || alert.type) {
      setAlert(EMPTY_ALERT);
    }
  };

  const handleFieldChange = (field) => (e) => {
    const value = field === "rememberMe" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    clearAlert();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || redirecting) return; // a login is already running (or finished): ignore repeat submits
    setAlert(EMPTY_ALERT);

    try {
      const data = await login({
        email: form.email,
        password: form.password,
        rememberMe: form.rememberMe,
      });

      const loggedInUser =
        data?.user ||
        data?.data?.user ||
        (data?.id || data?.email || data?.full_name || data?.name
          ? data
          : null);

      const role = String(
        loggedInUser?.user_role ?? loggedInUser?.role ?? "",
      ).toLowerCase();

      const fromLocation = location.state?.from;
      const fromPath = fromLocation?.pathname;

      const canRedirectToFrom =
        fromPath &&
        fromPath !== "/login" &&
        fromPath !== "/register" &&
        (!fromPath.startsWith("/admin") || role === "admin");

      const targetPath = canRedirectToFrom
        ? `${fromPath}${fromLocation?.search || ""}`
        : role === "admin"
          ? "/admin"
          : "/feed";

      setAlert({
        type: "success",
        message: "Login successful! Redirecting...",
      });

      redirectTimerRef.current = setTimeout(() => {
        // Back to the page they tried to open, otherwise /admin for admins and /feed for everyone else
        const target =
          location.state?.from?.pathname ||
          (isAdminUser(data?.user) ? "/admin" : "/feed");
        navigate(target, { replace: true });
      }, 800);
    } catch (error) {
      setAlert({
        type: "error",
        message: getErrorMessage(
          error,
          "Failed to login. Please check your credentials.",
        ),
      });
    }
  };

  return (
    <AuthLayout subtitle="Lost & Found Portal">
      <Alert type={alert.type} message={alert.message} onClose={clearAlert} />

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="e.g., name@cvsu.edu.ph"
          value={form.email}
          onChange={handleFieldChange("email")}
        />

        <Field
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={form.password}
          onChange={handleFieldChange("password")}
        />

        <div className="flex items-center justify-between pt-1 text-xs">
          <label className="flex items-center gap-2 text-muted">
            <input
              type="checkbox"
              checked={form.rememberMe}
              onChange={handleFieldChange("rememberMe")}
              className="accent-brand"
            />
            Remember me
          </label>

          <Link
            to="/forgot-password"
            className="font-semibold text-brand hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading || redirecting}
          className="w-full rounded-md bg-brand py-2 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Logging in..." : redirecting ? "Redirecting..." : "Login"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-muted">
        Don't have an account?{" "}
        <Link
          to="/register"
          className="font-semibold text-brand hover:underline"
        >
          Register here
        </Link>
      </p>
    </AuthLayout>
  );
}
