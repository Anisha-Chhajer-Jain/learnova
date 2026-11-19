import axios from "axios";
import { Platform } from "react-native";
import { getSessionValue } from "./sessionStorage";

const defaultApiUrl = Platform.OS === "web"
  ? "http://localhost:5000/api"
  : "http://10.0.2.2:5000/api";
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
