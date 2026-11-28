import axios from "axios";
import { storage } from "../utils/storage";

// Production backend API URL (Render)
// Environment variable EXPO_PUBLIC_API_URL takes precedence
const rawApiUrl =
  process.env.EXPO_PUBLIC_API_URL ||
  "https://learnova-1-dqs3.onrender.com/api";

// Ensure trailing slashes are removed and /api is properly formatted
const cleanApiUrl = rawApiUrl.replace(/\/+$/, "");
const API_URL = cleanApiUrl.endsWith("/api")
  ? cleanApiUrl
  : `${cleanApiUrl}/api`;

if (__DEV__) {
  console.log("Learnova API Base URL:", API_URL);
}

// Centralized Axios instance for all Learnova API requests
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach JWT token to all authenticated API requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await storage.getItem("learnova_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error("Error retrieving authentication token:", error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Standardized API error message extraction
export function getApiErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.code === "ECONNABORTED") {
    return "Request timed out. Please check your internet connection and try again.";
  }

  if (!error.response) {
    return `Cannot connect to Learnova backend at ${API_URL}. Please check your internet connection or backend status.`;
  }

  return fallback;
}

export default api;
