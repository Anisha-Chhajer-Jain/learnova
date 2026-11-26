import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import api from "../services/api";
import { storage } from "../utils/storage";

const TOKEN_KEY = "learnova_token";
const PROFILE_KEY = "learnova_profile";
const ONBOARDING_KEY = "campusmate_onboarding_complete";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const isRestoringRef = useRef(false);

  // Restore saved login session once on mount
  useEffect(() => {
    let active = true;

    if (isRestoringRef.current) return;
    isRestoringRef.current = true;

    const restoreSession = async () => {
      try {
        const [token, savedProfile, onboardingComplete] = await Promise.all([
          storage.getItem(TOKEN_KEY),
          storage.getItem(PROFILE_KEY),
          storage.getItem(ONBOARDING_KEY),
        ]);

        if (!active) return;

        if (onboardingComplete !== null) {
          setHasCompletedOnboarding(onboardingComplete === "true");
        }

        let parsedUser = null;
        if (savedProfile) {
          try {
            parsedUser = JSON.parse(savedProfile);
            if (active && parsedUser) {
              setUser(parsedUser);
            }
          } catch {
            await storage.removeItem(PROFILE_KEY);
          }
        }

        // Verify token with backend if present
        if (token) {
          try {
            const response = await api.get("/auth/me");
            if (active && response.data?.user) {
              const updatedUser = response.data.user;
              setUser(updatedUser);
              await storage.setItem(PROFILE_KEY, JSON.stringify(updatedUser));
            }
          } catch (error) {
            // If the token is rejected with 401, clear stored credentials
            if (error.response?.status === 401) {
              await Promise.all([
                storage.removeItem(TOKEN_KEY),
                storage.removeItem(PROFILE_KEY),
              ]);
              if (active) {
                setUser(null);
              }
            }
          }
        }
      } catch (error) {
        console.warn("Session restoration error:", error?.message || error);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      active = false;
    };
  }, []);

  // Save session upon successful authentication
  const saveSession = useCallback(async (response) => {
    const { token, user: profile } = response.data || {};

    if (!token || !profile) {
      throw new Error("The server returned an incomplete sign-in response.");
    }

    await Promise.all([
      storage.setItem(TOKEN_KEY, token),
      storage.setItem(PROFILE_KEY, JSON.stringify(profile)),
      storage.setItem(ONBOARDING_KEY, "true"),
    ]);

    setUser(profile);
    setHasCompletedOnboarding(true);
  }, []);

  // Sign in
  const signIn = useCallback(async (email, password) => {
    const response = await api.post("/auth/login", {
      email: email.trim(),
      password,
    });
    await saveSession(response);
    return response.data?.user;
  }, [saveSession]);

  // Register
  const register = useCallback(async (name, email, password) => {
    const response = await api.post("/auth/register", {
      name: name.trim(),
      email: email.trim(),
      password,
    });
    await saveSession(response);
    return response.data?.user;
  }, [saveSession]);

  // Sign out
  const signOut = useCallback(async () => {
    await Promise.all([
      storage.removeItem(TOKEN_KEY),
      storage.removeItem(PROFILE_KEY),
    ]);
    setUser(null);
  }, []);

  // Complete onboarding
  const completeOnboarding = useCallback(async () => {
    await storage.setItem(ONBOARDING_KEY, "true");
    setHasCompletedOnboarding(true);
  }, []);

  // Update user profile
  const updateProfile = useCallback(async (updates) => {
    const response = await api.patch("/auth/me", updates);

    if (!response.data?.user) {
      throw new Error("The server did not return the updated profile.");
    }

    const updatedUser = response.data.user;
    await storage.setItem(PROFILE_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
    return updatedUser;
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
  }), [
    user,
    isLoading,
    hasCompletedOnboarding,
    signIn,
    register,
    signOut,
    completeOnboarding,
    updateProfile,
  ]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom authentication hook
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
