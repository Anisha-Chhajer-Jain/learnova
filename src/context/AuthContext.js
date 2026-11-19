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

const DEFAULT_USER = {
  _id: "student-demo-01",
  id: "student-demo-01",
  name: "Learnova Student",
  email: "student@learnova.edu",
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(DEFAULT_USER);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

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
      console.warn("Could not restore the saved Learnova session:", error);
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
    setUser(DEFAULT_USER);
  }, []);

  const completeOnboarding = useCallback(async () => {
    await setSessionValue(ONBOARDING_KEY, "true");
    setHasCompletedOnboarding(true);
  }, []);

  const updateProfile = useCallback(async (updates) => {
    const response = await api.patch("/auth/me", updates);
    if (!response.data.user) throw new Error("The server did not return the updated profile.");
    await setSessionValue(PROFILE_KEY, JSON.stringify(response.data.user));
    setUser(response.data.user);
    return response.data.user;
  }, []);

  const value = useMemo(() => ({
    user,
    isLoading,
    hasCompletedOnboarding,
    signIn,
    register,
    signOut,
    completeOnboarding,
    updateProfile,
  }), [user, isLoading, hasCompletedOnboarding, signIn, register, signOut, completeOnboarding, updateProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
