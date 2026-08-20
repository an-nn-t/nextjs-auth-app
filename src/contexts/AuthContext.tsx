"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiLogin, apiLogout, apiRefresh, type PublicUser } from "@/lib/api";

interface AuthContextValue {
  user: PublicUser | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Refresh a bit before the 15-minute access token actually expires, so a
// user active in the tab never hits a 401 from normal API calls (minimal
// "silent refresh" — the full feature is optional, but some
// form of it is needed just to survive a page reload since the access token
// itself lives only in memory, never in a readable cookie or localStorage).
const REFRESH_MARGIN_SECONDS = 60;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Holds the latest scheduleRefresh so the recurring timeout can call back
  // into it without referencing the useCallback-memoized binding directly
  // (which would be a self-referential recursion inside its own body).
  const scheduleRefreshRef = useRef<(expiresInSeconds: number) => void>(() => {});

  const scheduleRefresh = useCallback((expiresInSeconds: number) => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    const delayMs = Math.max(expiresInSeconds - REFRESH_MARGIN_SECONDS, 5) * 1000;
    refreshTimer.current = setTimeout(() => {
      apiRefresh()
        .then((data) => {
          setAccessToken(data.accessToken);
          setUser(data.user);
          scheduleRefreshRef.current(data.accessTokenExpiresIn);
        })
        .catch(() => {
          setAccessToken(null);
          setUser(null);
        });
    }, delayMs);
  }, []);

  useEffect(() => {
    scheduleRefreshRef.current = scheduleRefresh;
  }, [scheduleRefresh]);

  useEffect(() => {
    let cancelled = false;
    apiRefresh()
      .then((data) => {
        if (cancelled) return;
        setAccessToken(data.accessToken);
        setUser(data.user);
        scheduleRefresh(data.accessTokenExpiresIn);
      })
      .catch(() => {
        // No valid refresh-token cookie yet — simply not logged in.
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    };
  }, [scheduleRefresh]);

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      const data = await apiLogin(email, password, rememberMe);
      setAccessToken(data.accessToken);
      setUser(data.user);
      scheduleRefresh(data.accessTokenExpiresIn);
    },
    [scheduleRefresh]
  );

  const logout = useCallback(async () => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    await apiLogout().catch(() => {});
    setAccessToken(null);
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const data = await apiRefresh();
    setAccessToken(data.accessToken);
    setUser(data.user);
    scheduleRefresh(data.accessTokenExpiresIn);
  }, [scheduleRefresh]);

  const value = useMemo(
    () => ({ user, accessToken, isLoading, login, logout, refresh }),
    [user, accessToken, isLoading, login, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
