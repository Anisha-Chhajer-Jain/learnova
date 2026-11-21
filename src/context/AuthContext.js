import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import {
  getSessionValue,
  removeSessionValue,
  setSessionValue,
} from "../services/sessionStorage";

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
          getSessionValue(TOKEN_KEY),
          getSessionValue(PROFILE_KEY),
          getSessionValue(ONBOARDING_KEY),
        ]);
        if (!active) return;
        setHasCompletedOnboarding(onboardingComplete === "true");

        if (!token) return;
        if (savedProfile) {
          try {
            setUser(JSON.parse(savedProfile));
          } catch {
            await removeSessionValue(PROFILE_KEY);
          }
        }

        try {
          const response = await api.get("/auth/me");
          if (!active) return;
          setUser(response.data.user);
          await setSessionValue(PROFILE_KEY, JSON.stringify(response.data.user));
        } catch (error) {
          if (error.response?.status === 401) {
            await Promise.all([
              removeSessionValue(TOKEN_KEY),
              removeSessionValue(PROFILE_KEY),
            ]);
            if (active) setUser(null);
          }
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    restoreSession().catch((error) => {
      console.warn("Could not restore the saved UniFlow session:", error);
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
      setSessionValue(TOKEN_KEY, token),
      setSessionValue(PROFILE_KEY, JSON.stringify(profile)),
      setSessionValue(ONBOARDING_KEY, "true"),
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
      removeSessionValue(TOKEN_KEY),
      removeSessionValue(PROFILE_KEY),
    ]);
    setUser(null);
  }, []);

  const completeOnboarding = useCallback(async () => {
    await setSessionValue(ONBOARDING_KEY, "true");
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
