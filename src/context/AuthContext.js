import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";
import api from "../services/api";

const TOKEN_KEY = "campusmate_token";
const PROFILE_KEY = "campusmate_profile";
const ONBOARDING_KEY = "campusmate_onboarding_complete";
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const [token, savedProfile, onboardingComplete] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(PROFILE_KEY),
          SecureStore.getItemAsync(ONBOARDING_KEY),
        ]);
        if (!active) return;
        setHasCompletedOnboarding(onboardingComplete === "true");

        if (!token) return;
        if (savedProfile) {
          try {
            setUser(JSON.parse(savedProfile));
          } catch {
            await SecureStore.deleteItemAsync(PROFILE_KEY);
          }
        }

        try {
          const response = await api.get("/auth/me");
          if (!active) return;
          setUser(response.data.user);
          await SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(response.data.user));
        } catch (error) {
          if (error.response?.status === 401) {
            await Promise.all([
              SecureStore.deleteItemAsync(TOKEN_KEY),
              SecureStore.deleteItemAsync(PROFILE_KEY),
            ]);
            if (active) setUser(null);
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    restoreSession().catch((error) => {
      console.warn("Could not restore the saved CampusMate session:", error);
    });
    return () => {
      active = false;
    };
  }, []);

  const saveSession = useCallback(async (response) => {
    const { token, user: profile } = response.data;
    if (!token || !profile) {
      throw new Error("The server returned an incomplete sign-in response.");
    }
    await Promise.all([
      SecureStore.setItemAsync(TOKEN_KEY, token),
      SecureStore.setItemAsync(PROFILE_KEY, JSON.stringify(profile)),
      SecureStore.setItemAsync(ONBOARDING_KEY, "true"),
    ]);
    setUser(profile);
    setHasCompletedOnboarding(true);
  }, []);

  const signIn = useCallback(async (email, password) => {
    const response = await api.post("/auth/login", { email: email.trim(), password });
    await saveSession(response);
  }, [saveSession]);

  const register = useCallback(async (name, email, password) => {
    const response = await api.post("/auth/register", {
      name: name.trim(),
      email: email.trim(),
      password,
    });
    await saveSession(response);
  }, [saveSession]);

  const signOut = useCallback(async () => {
    await Promise.all([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(PROFILE_KEY),
    ]);
    setUser(null);
  }, []);

  const completeOnboarding = useCallback(async () => {
    await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
    setHasCompletedOnboarding(true);
  }, []);

  const value = useMemo(() => ({
    user,
    isLoading,
    hasCompletedOnboarding,
    signIn,
    register,
    signOut,
    completeOnboarding,
  }), [user, isLoading, hasCompletedOnboarding, signIn, register, signOut, completeOnboarding]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
