import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import Alert from "../components/Alert";
import AuthLayout, { Field } from "../components/AuthLayout";

const EMAIL_DOMAIN = "@cvsu.edu.ph";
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
      if (!v) return "CvSU email address is required.";
      if (v.length > 100) return "Email must not exceed 100 characters.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) {
        return "Enter a valid email address.";
      }
      if (!/^[^\s@]+@cvsu\.edu\.ph$/.test(v)) {
        return `Must use a valid ${EMAIL_DOMAIN} email.`;
      }

      return "";
    }
    case "password": {
      if (!value) return "Password is required.";
      if (value.length < 8) return "Password must be at least 8 characters.";

      // Check exact UTF-8 byte length for bycrypt's 72-byte limit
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
  const { user, register } = useAuth();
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
      const data = await register({
        full_name: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      setAlert({
        type: "success",
        message: data.message || "Account created successfully! Redirecting…",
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
          label="CvSU Email Address"
          type="email"
          autoComplete="email"
          placeholder="name@cvsu.edu.ph"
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
          placeholder="Create password"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          error={showError("password")}
          hint="8+ characters with uppercase, lowercase and a number."
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-blue-800 py-2 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Creating account…" : "Create Account"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-gray-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-blue-700 hover:underline"
        >
          Login here
        </Link>
      </p>
    </AuthLayout>
  );
}
