import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

function getBrowserStorage() {
  if (typeof window === "undefined") return null;
  return window.localStorage;
}

export async function getSessionValue(key) {
  if (Platform.OS === "web") {
    return getBrowserStorage()?.getItem(key) ?? null;
  }
  return SecureStore.getItemAsync(key);
}

export async function setSessionValue(key, value) {
  if (Platform.OS === "web") {
    const storage = getBrowserStorage();
    if (!storage) throw new Error("Browser storage is not available.");
    storage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export async function removeSessionValue(key) {
  if (Platform.OS === "web") {
    getBrowserStorage()?.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}
