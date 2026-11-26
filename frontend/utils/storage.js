import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

function isWeb() {
  return Platform.OS === "web";
}

function getWebLocalStorage() {
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Centralized cross-platform storage utility.
 * - Uses Expo SecureStore on Android and iOS (hardware-backed encrypted storage).
 * - Uses localStorage on Web (SSR-safe, avoids SecureStore unsupported errors).
 */
export const storage = {
  /**
   * Retrieve a value by key.
   * @param {string} key
   * @returns {Promise<string|null>}
   */
  async getItem(key) {
    try {
      if (isWeb()) {
        const store = getWebLocalStorage();
        return store ? store.getItem(key) : null;
      }
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.warn(`[storage] Failed to get item "${key}":`, error?.message || error);
      return null;
    }
  },

  /**
   * Store a value by key.
   * @param {string} key
   * @param {string} value
   * @returns {Promise<void>}
   */
  async setItem(key, value) {
    try {
      const stringValue = typeof value === "string" ? value : JSON.stringify(value);
      if (isWeb()) {
        const store = getWebLocalStorage();
        if (store) {
          store.setItem(key, stringValue);
        }
        return;
      }
      await SecureStore.setItemAsync(key, stringValue);
    } catch (error) {
      console.warn(`[storage] Failed to set item "${key}":`, error?.message || error);
    }
  },

  /**
   * Remove a value by key.
   * @param {string} key
   * @returns {Promise<void>}
   */
  async removeItem(key) {
    try {
      if (isWeb()) {
        const store = getWebLocalStorage();
        if (store) {
          store.removeItem(key);
        }
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.warn(`[storage] Failed to remove item "${key}":`, error?.message || error);
    }
  },
};

export default storage;
