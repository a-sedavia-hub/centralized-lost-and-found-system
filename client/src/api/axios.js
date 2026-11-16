import axios from "axios";


const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});


export function getErrorMessage(err, fallback = "Something went wrong. Please try again.") {
  if (err?.response) {
    const data = err.response.data;
   s
    return (
      data?.message ||
      data?.error ||
      data?.errors?.[0]?.msg ||
      fallback
    );
  }
  if (err?.code === "ECONNABORTED") return "The server took too long to respond.";
  if (err?.request) return "Cannot reach the server. Check your connection and try again.";
  return fallback;
}

export default api;