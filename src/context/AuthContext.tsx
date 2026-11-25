'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiGet, apiPost, getStoredToken, setStoredToken } from '@/lib/api';
import type { AppFeatures, AuthState, User } from '@/types';

interface AuthContextValue extends AuthState {
  features: AppFeatures;
  featuresLoaded: boolean;
  login: (email: string, password: string) => Promise<User>;
  registerReader: (payload: { name: string; email: string; password: string }) => Promise<User>;
  setupAdmin: (payload: {
    name: string;
    email: string;
    password: string;
    designation?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const DEFAULT_FEATURES: AppFeatures = {
  multiRoleWorkflow: false,
  readerEngagementEnabled: true,
  workflowMode: 'solo-admin-reader-2',
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
  initialFeatures,
}: {
  children: React.ReactNode;
  initialFeatures?: AppFeatures;
}) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
  });
  const [features, setFeatures] = useState<AppFeatures>(initialFeatures || DEFAULT_FEATURES);
  const [featuresLoaded, setFeaturesLoaded] = useState(Boolean(initialFeatures));

  const loadFeatures = useCallback(async () => {
    try {
      const cfg = await apiGet<AppFeatures>('/api/config');
      setFeatures(cfg);
    } catch {
      setFeatures(initialFeatures || DEFAULT_FEATURES);
    } finally {
      setFeaturesLoaded(true);
    }
  }, [initialFeatures]);

  const checkAuth = useCallback(async () => {
    const token = getStoredToken();
    try {
      // /api/auth/me works via HttpOnly cookie OR Bearer token
      const user = await apiGet<User>('/api/auth/me');
      setState({
        user,
        token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      if (token) setStoredToken(null);
      setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
    }
  }, []);

  useEffect(() => {
    if (!initialFeatures) loadFeatures();
    checkAuth();
  }, [initialFeatures, loadFeatures, checkAuth]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await apiPost<{ token: string; user: User }>('/api/auth/login', { email, password });
    setStoredToken(res.token);
    setState({ user: res.user, token: res.token, isAuthenticated: true, isLoading: false });
    return res.user;
  };

  const registerReader = async (payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<User> => {
    const res = await apiPost<{ token: string; user: User }>('/api/auth/register', payload);
    setStoredToken(res.token);
    setState({ user: res.user, token: res.token, isAuthenticated: true, isLoading: false });
    return res.user;
  };

  const setupAdmin = async (payload: {
    name: string;
    email: string;
    password: string;
    designation?: string;
  }): Promise<User> => {
    const res = await apiPost<{ token: string; user: User }>('/api/auth/setup', payload);
    setStoredToken(res.token);
    setState({ user: res.user, token: res.token, isAuthenticated: true, isLoading: false });
    return res.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await apiPost('/api/auth/logout');
    } catch {
      // ignore
    }
    setStoredToken(null);
    setState({ user: null, token: null, isAuthenticated: false, isLoading: false });
  };

  return (
    <AuthContext.Provider
      value={{
        ...state,
        features,
        featuresLoaded,
        login,
        registerReader,
        setupAdmin,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
