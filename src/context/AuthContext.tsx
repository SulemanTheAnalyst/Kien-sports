import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { kienApi, setAccessToken, ApiError, type AuthSession } from '../services/api';
import type { User } from '../types';

/**
 * Authentication context.
 *
 * - The 15-minute access token lives in memory only.
 * - Sessions survive reloads via the httpOnly `kien_refresh` cookie
 *   (POST /auth/refresh), never via browser storage.
 * - 401 responses elsewhere transparently trigger one refresh + retry
 *   (see services/api.ts).
 */

interface AuthContextType {
  user: User | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; firstName: string; lastName: string; phone?: string }) => Promise<void>;
  acceptSession: (session: AuthSession) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  wishlistCount: number;
  refreshWishlistCount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [wishlistCount, setWishlistCount] = useState(0);

  const refreshWishlistCount = useCallback(async () => {
    if (!user) {
      setWishlistCount(0);
      return;
    }
    try {
      const items = await kienApi.account.wishlist.list();
      setWishlistCount(Array.isArray(items) ? items.length : 0);
    } catch {
      setWishlistCount(0);
    }
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const account = await kienApi.account.get();
        if (!cancelled) setUser(account);
      } catch {
        // Not signed in (refresh cookie absent/expired). That is a normal state.
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    void refreshWishlistCount();
  }, [refreshWishlistCount]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const data = await kienApi.auth.login({ email, password });
      setAccessToken(data.accessToken);
      setUser(data.user);
    } catch (err) {
      setAccessToken(null);
      throw err instanceof ApiError ? err : new ApiError(0, 'NETWORK', 'Could not sign in. Please try again.');
    }
  }, []);

  const register = useCallback(
    async (input: { email: string; password: string; firstName: string; lastName: string; phone?: string }) => {
      try {
        const data = await kienApi.auth.register(input);
        setAccessToken(data.accessToken);
        setUser(data.user);
      } catch (err) {
        setAccessToken(null);
        throw err instanceof ApiError ? err : new ApiError(0, 'NETWORK', 'Could not create your account. Please try again.');
      }
    },
    []
  );

  const acceptSession = useCallback((session: AuthSession) => {
    setAccessToken(session.accessToken);
    setUser(session.user);
  }, []);
  const refreshUser = useCallback(async () => {
    setUser(await kienApi.account.get());
  }, []);

  const logout = useCallback(async () => {
    try {
      await kienApi.auth.logout();
    } catch {
      // Clear local state even if the server call fails.
    } finally {
      setAccessToken(null);
      setUser(null);
      setWishlistCount(0);
    }
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({ user, initializing, login, register, acceptSession, refreshUser, logout, wishlistCount, refreshWishlistCount }),
    [user, initializing, login, register, acceptSession, refreshUser, logout, wishlistCount, refreshWishlistCount]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
