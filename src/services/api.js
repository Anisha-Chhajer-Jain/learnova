import axios from "axios";
import { NativeModules, Platform } from "react-native";
import { getSessionValue } from "./sessionStorage";

function getDevServerHost() {
  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (typeof scriptURL === "string") {
    const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?/i);
    if (match?.[1] && match[1] !== "localhost" && match[1] !== "127.0.0.1") {
      return match[1];
    }
  }
  return null;
}

const devHost = Platform.OS === "web" ? null : getDevServerHost();
const defaultApiUrl = Platform.OS === "web"
  ? "http://localhost:5000/api"
  : `http://${devHost || "10.0.2.2"}:5000/api`;
const baseURL = process.env.EXPO_PUBLIC_API_URL || defaultApiUrl;

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use(async (config) => {
  const token = await getSessionValue("campusmate_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function getApiErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error.response?.data?.message) return error.response.data.message;
  if (error.code === "ECONNABORTED") return "The request timed out. Check your connection and retry.";
  if (!error.response) return "Cannot reach Learnova. Check the API address and your connection.";
  return fallback;
}

export default api;
