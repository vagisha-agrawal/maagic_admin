/**
 * Authentication Service Abstraction
 *
 * Structured so Firebase Auth / Supabase Auth / Custom JWT Backend can
 * replace this module without altering React pages or components.
 *
 * DEMO CREDENTIALS are isolated cleanly for the initial offline/local build.
 */

const SESSION_KEY = 'maagic_admin_session_v1';

// Clearly isolated demo-only credentials (never use plain-text credentials in production backend)
const DEMO_ADMIN_PROFILE = {
  id: 'admin_001',
  name: 'MAAGIC Administrator',
  role: 'Chief Administrator',
  email: 'admin@maagic.org',
  username: 'admin',
  organization: 'MAAGIC – GIC BBK',
};

const DEMO_SECRET_CHECK = 'maagic@2026';

export const DEMO_HINT = {
  email: DEMO_ADMIN_PROFILE.email,
  username: DEMO_ADMIN_PROFILE.username,
  password: DEMO_SECRET_CHECK,
};

function readRawSession() {
  try {
    const local = window.localStorage.getItem(SESSION_KEY);
    if (local) return { data: JSON.parse(local), storage: 'local' };
    const sess = window.sessionStorage.getItem(SESSION_KEY);
    if (sess) return { data: JSON.parse(sess), storage: 'session' };
  } catch (err) {
    console.error('Failed to read auth session:', err);
  }
  return null;
}

export const authService = {
  getSession() {
    const found = readRawSession();
    if (!found || !found.data) return null;
    if (found.data.expiresAt && Date.now() > found.data.expiresAt) {
      this.clearSession();
      return null;
    }
    return found.data;
  },

  clearSession() {
    try {
      window.localStorage.removeItem(SESSION_KEY);
      window.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore storage errors on clear
    }
  },

  async login({ identifier, password, rememberMe = false }) {
    // Simulate realistic network latency for loading state feedback
    await new Promise((resolve) => setTimeout(resolve, 420));

    const cleanId = String(identifier || '').trim().toLowerCase();
    const cleanPwd = String(password || '');

    if (!cleanId || !cleanPwd) {
      throw new Error('Please enter both your admin email/username and password.');
    }

    const matchesUser =
      cleanId === DEMO_ADMIN_PROFILE.email.toLowerCase() ||
      cleanId === DEMO_ADMIN_PROFILE.username.toLowerCase();

    if (!matchesUser || cleanPwd !== DEMO_SECRET_CHECK) {
      throw new Error('Invalid credentials. Please check your email/username and password.');
    }

    const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 12 * 60 * 60 * 1000;
    const session = {
      user: { ...DEMO_ADMIN_PROFILE },
      rememberMe,
      authenticatedAt: new Date().toISOString(),
      expiresAt: Date.now() + ttlMs,
      authProvider: 'demo-local',
    };

    this.clearSession();
    const targetStorage = rememberMe ? window.localStorage : window.sessionStorage;
    targetStorage.setItem(SESSION_KEY, JSON.stringify(session));

    return session;
  },

  async logout() {
    this.clearSession();
    return true;
  },
};
