import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Alert from "../components/Alert";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../services/api";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [alert, setAlert] = useState({
    type: "",
    message: "",
  });

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    setAlert({
      type: "",
      message: "",
    });
    try {
      await login({ email, password });
      setAlert({
        type: "success",
        message: "Login successful! Redirecting...",
      });
      setTimeout(() => {
        navigate("/feed");
      }, 1000);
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
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4">
      <div className="w-full max-w-sm bg-white rounded-xl shadow-md p-6">
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-blue-950 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-white text-2xl">🎓</span>
          </div>

          <h1 className="text-xl font-bold text-gray-900">CvSU Bacoor</h1>

          <p className="text-xs text-gray-500 mt-1">Lost & Found Portal</p>
        </div>

        <Alert
          type={alert.type}
          message={alert.message}
          onClose={() => setAlert({ type: "", message: "" })}
        />

        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">Email</label>

            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setAlert({ type: "", message: "" });
              }}
              placeholder="name@cvsu.edu.ph"
              required
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="mb-3">
            <label className="block text-sm font-medium mb-1">Password</label>

            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setAlert({ type: "", message: "" });
              }}
              placeholder="Enter your password"
              required
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="flex items-center justify-between text-xs mb-5">
            <label className="flex items-center gap-2 text-gray-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-blue-500"
              />
              Remember me
            </label>

            <Link
              to="/forgot-password"
              className="text-blue-500 font-semibold hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            className="w-full bg-blue-800 text-white py-2 rounded-md font-semibold text-sm hover:bg-blue-900 transition"
          >
            Login
          </button>
        </form>

        <p className="text-center text-xs text-gray-500 mt-5">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="text-blue-700 font-semibold hover:underline"
          >
            Register here
          </Link>
        </p>
      </div>
    </div>
  );
}
