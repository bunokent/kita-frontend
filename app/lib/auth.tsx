import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { api, getToken, setToken } from "./api";
import type { LoginResponse, MeResponse } from "../types/api";

interface AuthContextValue {
  email: string | null;
  displayName: string | null;
  setDisplayName: (displayName: string | null) => void;
  ready: boolean;
  /** First step: verifies password, triggers 2FA email. Resolves with the email on success. */
  login: (email: string, password: string) => Promise<{ email: string }>;
  /** Second step: verifies the 6-digit email token and issues a JWT. */
  verify2FA: (email: string, code: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // On start-up, call /auth/me. If it fails, log out.
  useEffect(() => {
    let cancelled = false;

    async function checkMe() {
      if (!getToken()) {
        setReady(true);
        return;
      }
      try {
        const { data } = await api.get<MeResponse>("/auth/me");
        if (!cancelled) {
          setEmail(data.email);
          setDisplayName(data.display_name ?? null);
        }
      } catch {
        setToken(null);
      } finally {
        if (!cancelled) {
          setReady(true);
        }
      }
    }

    checkMe();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (userEmail: string, password: string) => {
    const { data } = await api.post<LoginResponse>("/auth/login", {
      email: userEmail,
      password,
    });
    // If the server still returns a token (no 2FA), complete login immediately.
    if (data.token && !data.requires_verification) {
      setToken(data.token);
      setEmail(data.email);
      try {
        const { data: profile } = await api.get<MeResponse>("/auth/me");
        setDisplayName(profile.display_name ?? null);
      } catch {
        setDisplayName(null);
      }
    }
    return { email: data.email };
  }, []);

  const verify2FA = useCallback(async (userEmail: string, code: string) => {
    const { data } = await api.post<LoginResponse>("/auth/verify-2fa", {
      email: userEmail,
      code,
    });
    setToken(data.token);
    setEmail(data.email);
    try {
      const { data: profile } = await api.get<MeResponse>("/auth/me");
      setDisplayName(profile.display_name ?? null);
    } catch {
      setDisplayName(null);
    }
  }, []);

  const updateDisplayName = useCallback((name: string | null) => {
    setDisplayName(name);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setEmail(null);
    setDisplayName(null);
  }, []);

  const value = useMemo(
    () => ({
      email,
      displayName,
      setDisplayName: updateDisplayName,
      ready,
      login,
      verify2FA,
      logout,
    }),
    [email, displayName, updateDisplayName, ready, login, verify2FA, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}