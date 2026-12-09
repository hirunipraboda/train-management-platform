import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authService } from '../services/authService';
import { AUTH_TOKEN_STORAGE_KEY, AUTH_EXPIRED_EVENT } from '../services/api';

const AuthContext = createContext(null);

const readStoredToken = () => {
  try {
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
};

const writeStoredToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => readStoredToken());
  const [loading, setLoading] = useState(() => Boolean(readStoredToken()));
  const [sessionNotice, setSessionNotice] = useState('');

  const clearSession = useCallback((notice = '') => {
    writeStoredToken(null);
    setToken(null);
    setUser(null);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  // Validate stored JWT against /api/auth/me on initial load
  useEffect(() => {
    let cancelled = false;
    const storedToken = readStoredToken();

    if (!storedToken) {
      setLoading(false);
      return undefined;
    }

    const validateSession = async () => {
      try {
        const verifiedUser = await authService.getCurrentUser();
        if (!cancelled) {
          if (verifiedUser) {
            setUser(verifiedUser);
            setToken(storedToken);
          } else {
            clearSession();
          }
        }
      } catch {
        if (!cancelled) {
          clearSession();
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    validateSession();

    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  // Listen for 401 expired-session events from Axios interceptor
  useEffect(() => {
    const handleAuthExpired = () => {
      clearSession('Your session has expired. Please sign in again.');
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, [clearSession]);

  const login = useCallback(async ({ email, password }) => {
    const data = await authService.login({ email, password });
    writeStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setSessionNotice('');
    return data.user;
  }, []);

  const register = useCallback(async ({ fullName, email, password, phone }) => {
    const data = await authService.register({ fullName, email, password, phone });
    writeStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    setSessionNotice('');
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    clearSession('');
  }, [clearSession]);

  const clearSessionNotice = useCallback(() => setSessionNotice(''), []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(user && token),
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
    }),
    [user, token, loading, sessionNotice, clearSessionNotice, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
