import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { supabase, supabaseMissingConfig } from "./supabase";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return undefined;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    if (!supabase) {
      setAuthError(
        supabaseMissingConfig.length
          ? `Supabase Authentication is missing configuration: ${supabaseMissingConfig.join(", ")}`
          : "Supabase Authentication is not configured.",
      );
      return;
    }

    setAuthLoading(true);
    setAuthError("");

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin,
        },
      });
      if (error) throw error;
    } catch (error) {
      const message =
        error?.error_code === "validation_failed"
          ? "Google sign-in is not enabled in Supabase. Enable the Google provider in Authentication → Providers."
          : error?.message || "Google sign-in failed.";
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const signOutUser = async () => {
    if (!supabase) return;

    setAuthError("");
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (error) {
      setAuthError(error?.message || "Sign-out failed.");
    }
  };

  const value = useMemo(
    () => ({
      user,
      authLoading,
      authError,
      signInWithGoogle,
      signOutUser,
    }),
    [user, authLoading, authError],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return context;
}
