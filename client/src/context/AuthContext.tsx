import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { authApi } from '../api/authApi';
import { ApiError } from '../api/http';
import type { LoginPayload, LoginResponse, User } from '../api/types';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  accessToken: string | null;
  login: (payload: LoginPayload) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  /** Re-fetches the profile from /me, refreshing the access token once if it expired. */
  fetchProfile: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Holds the session in memory.
 *
 * The access token (15 min) lives only in React state — never in localStorage —
 * and the refresh token (7 days) stays in the backend's httpOnly cookie. On page
 * load the provider calls /refresh-token to obtain a new access token, then /me.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Mirrors accessToken so callbacks always see the latest value.
  const tokenRef = useRef<string | null>(null);
  // The backend rotates the refresh token on every call, so two concurrent
  // refreshes would invalidate each other. Share one in-flight request.
  const refreshPromiseRef = useRef<Promise<string> | null>(null);

  const setSession = useCallback((token: string, nextUser: User) => {
    tokenRef.current = token;
    setAccessToken(token);
    setUser(nextUser);
    setStatus('authenticated');
  }, []);

  const clearSession = useCallback(() => {
    tokenRef.current = null;
    setAccessToken(null);
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const refreshAccessToken = useCallback((): Promise<string> => {
    if (!refreshPromiseRef.current) {
      refreshPromiseRef.current = authApi
        .refreshToken()
        .then(({ accessToken: token }) => {
          tokenRef.current = token;
          setAccessToken(token);
          return token;
        })
        .finally(() => {
          refreshPromiseRef.current = null;
        });
    }
    return refreshPromiseRef.current;
  }, []);

  // Restore an existing session from the refresh cookie on first load.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const token = await refreshAccessToken();
        const { user: me } = await authApi.me(token);
        if (!cancelled) setSession(token, me);
      } catch {
        if (!cancelled) clearSession();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [refreshAccessToken, setSession, clearSession]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const response = await authApi.login(payload);
      setSession(response.accessToken, response.user);
      return response;
    },
    [setSession],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      // Even if the server call fails, drop the local session.
      clearSession();
    }
  }, [clearSession]);

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const fetchProfile = useCallback(async () => {
    const loadWith = async (token: string) => {
      const { user: me } = await authApi.me(token);
      setUser(me);
      return me;
    };

    try {
      if (!tokenRef.current) throw new ApiError('Not authenticated', 401);
      return await loadWith(tokenRef.current);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) throw error;
      try {
        const token = await refreshAccessToken();
        return await loadWith(token);
      } catch (refreshError) {
        clearSession();
        throw refreshError;
      }
    }
  }, [refreshAccessToken, clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, accessToken, login, logout, logoutAll, fetchProfile }),
    [status, user, accessToken, login, logout, logoutAll, fetchProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
