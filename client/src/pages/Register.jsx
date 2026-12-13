import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import Alert from "../components/Alert";
import AuthLayout, { Field } from "../components/AuthLayout";
import { usePageTitle } from "../components/hooks/usePageTitle";

const EMAIL_DOMAIN = "@cvsu.edu.ph"; // must match the rule in server/routes/authRoutes.js
const INITIAL_VALUES = { fullName: "", email: "", password: "" };

function validateField(name, value) {
  switch (name) {
    case "fullName": {
      const v = value.trim();
      if (!v) return "Full name is required.";
      if (v.length < 2) return "Full name must be at least 2 characters.";
      if (v.length > 100) return "Full name must not exceed 100 characters.";
      if (!/^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ\s.'-]*$/.test(v))
        return "Letters, spaces, periods, apostrophes and hyphens only.";
      return "";
    }

    case "email": {
      const v = value.trim().toLowerCase();
      if (!v) return "Email address is required.";
      if (v.length > 100) return "Email must not exceed 100 characters.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        return "Enter a valid email address.";
      }
      if (!v.endsWith(EMAIL_DOMAIN)) {
        return `Must use a valid ${EMAIL_DOMAIN} email.`;
      }

      return "";
    }
    case "password": {
      if (!value) return "Password is required.";
      if (value.length < 8) return "Password must be at least 8 characters.";

      const byteLength = new Blob([value]).size;
      if (byteLength > 72) {
        return "Password must not exceed 72 bytes.";
      }

      if (!/[A-Z]/.test(value)) return "Include at least one uppercase letter.";
      if (!/[a-z]/.test(value)) return "Include at least one lowercase letter.";
      if (!/\d/.test(value)) return "Include at least one number.";
      return "";
    }
    default:
      return "";
  }
}

function validateAll(values) {
  const errors = {};
  Object.keys(INITIAL_VALUES).forEach((name) => {
    const msg = validateField(name, values[name]);
    if (msg) errors[name] = msg;
  });
  return errors;
}

export default function Register() {
  usePageTitle("Register | DREI"); // Page title
  
  const { user, register, login } = useAuth();
  const navigate = useNavigate();

  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [alert, setAlert] = useState({ type: "", message: "" });

  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (user && !submitted) {
    return (
      <Navigate to={user.user_role === "Admin" ? "/admin" : "/feed"} replace />
    );
  }

  const clearAlert = () => setAlert({ type: "", message: "" });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    clearAlert();
    if (touched[name])
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearAlert();

    const validationErrors = validateAll(values);
    setErrors(validationErrors);
    setTouched({ fullName: true, email: true, password: true });

    const firstInvalid = Object.keys(validationErrors)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    try {
      setSubmitting(true);
      setSubmitted(true);
      const email = values.email.trim().toLowerCase();
      await register({
        full_name: values.fullName.trim(),
        email,
        password: values.password,
      });

      // The backend does not start a session when you register,
      // so log in with the same details to go straight to the feed
      try {
        await login({ email, password: values.password });
      } catch {
        // Account was created but the automatic login failed: let the user log in by hand
        setAlert({
          type: "success",
          message: "Account created! Please log in to continue.",
        });
        timerRef.current = setTimeout(
          () =>
            navigate("/login", {
              replace: true,
              state: { registered: true, email },
            }),
          1200,
        );
        return;
      }

      setAlert({
        type: "success",
        message: "Account created successfully! Taking you to the feed…",
      });
      timerRef.current = setTimeout(
        () => navigate("/feed", { replace: true }),
        1200,
      );
    } catch (err) {
      setSubmitted(false);
      if (err.response?.status === 409) {
        setErrors((prev) => ({
          ...prev,
          email: "This email is already registered.",
        }));
        setTouched((prev) => ({ ...prev, email: true }));
        setAlert({
          type: "error",
          message: getErrorMessage(err, "This email is already registered."),
        });
      } else {
        setAlert({
          type: "error",
          message: getErrorMessage(
            err,
            "Unable to create your account. Please try again.",
          ),
        });
      }
      setSubmitting(false);
    }
  };

  const showError = (name) => (touched[name] ? errors[name] : "");

  return (
    <AuthLayout subtitle="Lost & Found Portal">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert type={alert.type} message={alert.message} onClose={clearAlert} />

        <Field
          id="fullName"
          label="Full Name"
          type="text"
          autoComplete="name"
          placeholder="Juan Dela Cruz"
          value={values.fullName}
          onChange={handleChange}
          onBlur={handleBlur}
          error={showError("fullName")}
        />

        <Field
          id="email"
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="e.g., name@cvsu.edu.ph"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          error={showError("email")}
          hint="Must use a valid @cvsu.edu.ph email."
        />

        <Field
          id="password"
          label="Create Password"
          type="password"
          autoComplete="new-password"
          placeholder="Create a strong password"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={showError("password")}
          hint="8+ characters with uppercase, lowercase and a number."
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-brand py-2 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creating account…" : "Create Account"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-gray-500">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-brand hover:underline">
          Login here
        </Link>
      </p>
    </AuthLayout>
  );
}
