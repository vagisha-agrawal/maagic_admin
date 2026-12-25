import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService.js';
import { dataService } from '../services/dataService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => authService.getSession());
  const [authLoading, setAuthLoading] = useState(false);

  // Periodically check session expiration
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = authService.getSession();
      if (!current && session) {
        setSession(null);
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [session]);

  const login = useCallback(async ({ identifier, password, rememberMe }) => {
    setAuthLoading(true);
    try {
      const createdSession = await authService.login({ identifier, password, rememberMe });
      setSession(createdSession);
      dataService.addAuditLog({
        action: 'Admin Login',
        category: 'Auth',
        user: createdSession.user.name,
        recordId: createdSession.user.id,
        recordLabel: createdSession.user.email,
        description: `Administrator signed in (${rememberMe ? 'Remember Me enabled' : 'Session only'}).`,
      });
      return createdSession;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    const actor = session?.user?.name || 'MAAGIC Administrator';
    const actorId = session?.user?.id || 'admin_001';
    const actorEmail = session?.user?.email || '';
    await authService.logout();
    dataService.addAuditLog({
      action: 'Admin Logout',
      category: 'Auth',
      user: actor,
      recordId: actorId,
      recordLabel: actorEmail,
      description: 'Administrator signed out of MAAGIC Admin Panel.',
    });
    setSession(null);
  }, [session]);

  const value = {
    session,
    user: session?.user || null,
    isAuthenticated: Boolean(session?.user),
    authLoading,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
