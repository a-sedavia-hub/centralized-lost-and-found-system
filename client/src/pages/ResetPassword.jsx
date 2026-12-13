import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import Alert from "../components/Alert";
import AuthLayout, { Field } from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import { usePageTitle } from "../components/hooks/usePageTitle";

const EMPTY_ALERT = { type: "", message: "" };
const MIN_PASSWORD_LENGTH = 8;

export default function ResetPassword() {
  usePageTitle("Reset Password | DREI");

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { resetPassword } = useAuth();

  // Link from the email: /reset-password?token=...  -> token field is hidden.
  // No token in the URL: the user types the code from the email instead.
  const tokenFromUrl = searchParams.get("token") || "";

  const [form, setForm] = useState({
    token: tokenFromUrl,
    password: "",
    confirmPassword: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState(EMPTY_ALERT);

  const clearAlert = () => setAlert(EMPTY_ALERT);

  const handleFieldChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    clearAlert();
  };

  const validate = () => {
    if (!form.token.trim()) {
      return "Enter the reset code from your email.";
    }
    if (form.password.length < MIN_PASSWORD_LENGTH) {
      return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    }
    if (form.password !== form.confirmPassword) {
      return "Passwords don't match.";
    }
    return "";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const validationError = validate();
    if (validationError) {
      setAlert({ type: "error", message: validationError });
      return;
    }

    setAlert(EMPTY_ALERT);
    setSubmitting(true);

    try {
      await resetPassword({
        token: form.token.trim(),
        password: form.password,
      });

      // Login.jsx shows the success notice from this state.
      navigate("/login", { replace: true, state: { passwordReset: true } });
    } catch (error) {
      setAlert({
        type: "error",
        message: getErrorMessage(
          error,
          "This reset code is invalid or has expired. Request a new one.",
        ),
      });
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout subtitle="Set a new password">
      <Alert type={alert.type} message={alert.message} onClose={clearAlert} />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!tokenFromUrl && (
          <Field
            id="token"
            label="Reset code"
            type="text"
            autoComplete="one-time-code"
            placeholder="Enter the code from your email"
            value={form.token}
            onChange={handleFieldChange("token")}
          />
        )}

        <Field
          id="password"
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          value={form.password}
          onChange={handleFieldChange("password")}
        />

        <Field
          id="confirmPassword"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Re-enter your new password"
          value={form.confirmPassword}
          onChange={handleFieldChange("confirmPassword")}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-blue-800 py-2 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Saving..." : "Save new password"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-muted">
        Code expired?{" "}
        <Link
          to="/forgot-password"
          className="font-semibold text-brand hover:underline"
        >
          Request a new one
        </Link>
      </p>
    </AuthLayout>
  );
}
