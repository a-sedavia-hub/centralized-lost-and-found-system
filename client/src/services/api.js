import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;

// One shared helper for every error message in the app (defined in api/axios.js).
// It reads { message }, { error } or { errors: [...] } from the server and gives clear texts for
// "server not reachable" and "took too long" instead of the raw "Network Error".
export { getErrorMessage } from "../api/axios";