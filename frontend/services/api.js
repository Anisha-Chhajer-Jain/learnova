// import axios from "axios";
// import { NativeModules, Platform } from "react-native";
// import { storage } from "../utils/storage";

// function extractHost(url) {
//   if (typeof url !== "string" || !url) return null;
//   const match = url.match(/^(?:[a-z+.-]+:\/\/)?([^/:]+)(?::\d+)?/i);
//   const host = match?.[1];
//   if (host && host !== "localhost" && host !== "127.0.0.1") {
//     return host;
//   }
//   return null;
// }

// function getDevServerHost() {
//   const expoConstants =
//     globalThis?.expo?.modules?.ExponentConstants ||
//     NativeModules?.ExponentConstants ||
//     null;

//   const candidates = [
//     NativeModules?.SourceCode?.scriptURL,
//     expoConstants?.experienceUrl,
//     expoConstants?.debuggerHost,
//     expoConstants?.manifest2?.extra?.expoGo?.debuggerHost,
//   ];

//   for (const candidate of candidates) {
//     const host = extractHost(candidate);
//     if (host) return host;
//   }

//   return null;
// }

// const devHost = Platform.OS === "web" ? null : getDevServerHost();
// const defaultApiUrl = Platform.OS === "web"
//   ? "http://localhost:5000/api"
//   : `http://${devHost || "10.0.2.2"}:5000/api`;
// const baseURL = process.env.EXPO_PUBLIC_API_URL || defaultApiUrl;

// const api = axios.create({
//   baseURL,
//   timeout: 15000,
//   headers: { "Content-Type": "application/json" },
// });

// api.interceptors.request.use(async (config) => {
//   const token = await storage.getItem("learnova_token");
//   if (token) config.headers.Authorization = `Bearer ${token}`;
//   return config;
// });

// export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
//   if (error.response?.data?.message) return error.response.data.message;
//   if (error.code === "ECONNABORTED") return "The request timed out. Check your connection and retry.";
//   if (!error.response) {
//     return `Cannot reach Learnova at ${baseURL}. Make sure the backend server is running.`;
//   }
//   return fallback;
// }

// export default api;


import axios from "axios";
import { storage } from "../utils/storage";

// Your deployed Learnova backend on Render
const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  "https://learnova-1-dqs3.onrender.com/auth/login";

// Log the API URL to help debug connection issues
console.log("Learnova API URL:", API_URL);

// Create Axios instance
const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach JWT token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await storage.getItem("learnova_token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error("Error reading authentication token:", error);
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle API errors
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
