import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { adminService } from '../services/adminService';
import { ADMIN_TOKEN_STORAGE_KEY, ADMIN_AUTH_EXPIRED_EVENT } from '../services/adminApi';

const AdminAuthContext = createContext(null);

const readAdminToken = () => {
  try {
    return localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
};

const writeAdminToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

export const AdminAuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(() => readAdminToken());
  const [loading, setLoading] = useState(() => Boolean(readAdminToken()));
  const [sessionNotice, setSessionNotice] = useState('');

  const clearAdminSession = useCallback((notice = '') => {
    writeAdminToken(null);
    setToken(null);
    setAdmin(null);
    if (notice) setSessionNotice(notice);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const stored = readAdminToken();
    if (!stored) {
      setLoading(false);
      return undefined;
    }

    const verify = async () => {
      try {
        const verifiedAdmin = await adminService.getMe();
        if (!cancelled) {
          if (verifiedAdmin && verifiedAdmin.role === 'ADMIN') {
            setAdmin(verifiedAdmin);
            setToken(stored);
          } else {
            clearAdminSession();
          }
        }
      } catch {
        if (!cancelled) {
          clearAdminSession();
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    verify();
    return () => {
      cancelled = true;
    };
  }, [clearAdminSession]);

  useEffect(() => {
    const onExpired = () => {
      clearAdminSession('Your administrator session has expired. Please sign in again.');
    };
    window.addEventListener(ADMIN_AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(ADMIN_AUTH_EXPIRED_EVENT, onExpired);
  }, [clearAdminSession]);

  const login = useCallback(async ({ username, password }) => {
    const data = await adminService.login({ username, password });
    if (!data?.admin || data.admin.role !== 'ADMIN') {
      throw new Error('Administrator access is restricted to authorized ADMIN accounts.');
    }
    writeAdminToken(data.token);
    setToken(data.token);
    setAdmin(data.admin);
    setSessionNotice('');
    return data.admin;
  }, []);

  const logout = useCallback(async () => {
    await adminService.logout();
    clearAdminSession('');
  }, [clearAdminSession]);

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    const res = await adminService.changePassword({ currentPassword, newPassword });
    if (res?.token) {
      writeAdminToken(res.token);
      setToken(res.token);
    }
    if (res?.admin) {
      setAdmin(res.admin);
    } else {
      setAdmin((prev) => (prev ? { ...prev, mustChangePassword: false } : prev));
    }
    return res;
  }, []);

  const clearSessionNotice = useCallback(() => setSessionNotice(''), []);

  const value = useMemo(
    () => ({
      admin,
      token,
      loading,
      isAdminAuthenticated: Boolean(admin && token && admin.role === 'ADMIN'),
      sessionNotice,
      clearSessionNotice,
      login,
      logout,
      changePassword,
    }),
    [admin, token, loading, sessionNotice, clearSessionNotice, login, logout, changePassword]
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return ctx;
};

export const useOptionalAdminAuth = () => useContext(AdminAuthContext);
