import { useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../components/Alert";
import AuthLayout, { Field } from "../components/AuthLayout";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";
import { usePageTitle } from "../components/hooks/usePageTitle";

const EMPTY_ALERT = { type: "", message: "" };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  usePageTitle("Forgot Password | DREI");
  const { forgotPassword } = useAuth();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const [alert, setAlert] = useState(EMPTY_ALERT);

  const clearAlert = () => setAlert(EMPTY_ALERT);

  const handleChange = (e) => {
    setEmail(e.target.value);
    clearAlert();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setAlert({ type: "error", message: "Enter a valid email address." });
      return;
    }

    setAlert(EMPTY_ALERT);
    setSubmitting(true);

    try {
      await forgotPassword(cleanEmail);
      setSentTo(cleanEmail);
    } catch (error) {
      setAlert({
        type: "error",
        message: getErrorMessage(
          error,
          "We couldn't send the reset email. Please try again.",
        ),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleTryAgain = () => {
    setSentTo("");
    clearAlert();
  };

  // Confirmation state: same wording whether or not the email has an account,
  // so the page doesn't reveal which emails are registered.
  if (sentTo) {
    return (
      <AuthLayout subtitle="Reset your password">
        <Alert
          type="success"
          message={`If an account exists for ${sentTo}, we've sent instructions to reset your password.`}
        />

        <div className="space-y-3 text-center text-xs text-muted">
          <p>
            Didn't get it? Check your spam folder, or{" "}
            <button
              type="button"
              onClick={handleTryAgain}
              className="font-semibold text-blue-700 hover:underline"
            >
              try a different email
            </button>
            .
          </p>

          <p>
            Already have a code?{" "}
            <Link
              to="/reset-password"
              state={{ email: sentTo }}
              className="font-semibold text-blue-700 hover:underline"
            >
              Enter it here
            </Link>
          </p>

          <p>
            <Link
              to="/login"
              className="font-semibold text-blue-700 hover:underline"
            >
              Back to login
            </Link>
          </p>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout subtitle="Reset your password">
      <p className="mb-4 text-sm text-muted">
        Enter the email you registered with and we'll send you instructions to
        reset your password.
      </p>

      <Alert type={alert.type} message={alert.message} onClose={clearAlert} />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="Enter your Gmail"
          value={email}
          onChange={handleChange}
        />

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-brand py-2 text-sm font-semibold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Sending..." : "Send reset instructions"}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-muted">
        Remembered it?{" "}
        <Link to="/login" className="font-semibold text-brand hover:underline">
          Back to login
        </Link>
      </p>
    </AuthLayout>
  );
}
