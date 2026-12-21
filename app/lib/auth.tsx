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
  username: string | null;
  displayName: string | null;
  setDisplayName: (displayName: string | null) => void;
  ready: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(null);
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
          setUsername(data.username);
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

  const login = useCallback(async (user: string, password: string) => {
    const { data } = await api.post<LoginResponse>("/auth/login", {
      username: user,
      password,
    });
    setToken(data.token);
    setUsername(data.username);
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
    setUsername(null);
    setDisplayName(null);
  }, []);

  const value = useMemo(
    () => ({
      username,
      displayName,
      setDisplayName: updateDisplayName,
      ready,
      login,
      logout,
    }),
    [username, displayName, updateDisplayName, ready, login, logout],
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
