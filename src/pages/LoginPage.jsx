import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PWAInstallButton } from '../pwa/PWAInstallPrompt.jsx';
import { DEMO_HINT } from '../services/authService.js';

export function LoginPage() {
  const { isAuthenticated, login, authLoading } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  if (isAuthenticated) {
    const target = location.state?.from?.pathname || '/admin/dashboard';
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const nextFieldErrors = {};
    if (!identifier.trim()) nextFieldErrors.identifier = 'Admin email or username is required.';
    if (!password) nextFieldErrors.password = 'Password is required.';
    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }
    setFieldErrors({});

    try {
      await login({ identifier, password, rememberMe });
      toast.success('Welcome to MAAGIC Admin Panel.', 'Signed In');
      const target = location.state?.from?.pathname || '/admin/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    }
  };

  const fillDemoCredentials = () => {
    setIdentifier(DEMO_HINT.email);
    setPassword(DEMO_HINT.password);
    setError('');
    setFieldErrors({});
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left Institutional Brand Panel (Desktop) */}
      <div className="hidden lg:flex lg:w-[46%] flex-col justify-between bg-navy-900 p-12 text-white">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 border border-amber-400/60 font-display text-2xl font-extrabold text-white">
            M
          </div>
          <div>
            <p className="font-display text-xl font-bold tracking-tight">MAAGIC</p>
            <p className="text-xs text-slate-300">Alumni Association of GIC BBK</p>
          </div>
        </div>

        <div className="max-w-md space-y-5">
          <h1 className="font-display text-3xl font-bold leading-tight text-white [text-wrap:balance]">
            Administration &amp; Financial Management System
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Securely manage Life and General Member registers, track member contributions,
            coordinate alumni events, monitor donations and expenses, and generate audit-ready
            financial reports for Government Inter College, Barabanki.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15 text-xs text-slate-300">
            <div>
              <p className="font-semibold text-white">Private Alumni Records</p>
              <p className="mt-1 text-slate-400">
                Protected directory access exclusively for authorized office bearers.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white">Installable Mobile App</p>
              <p className="mt-1 text-slate-400">
                Add MAAGIC Admin to your phone home screen for offline-ready access.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          MAAGIC – Members of Alumni Association of GIC BBK · Confidential Administrative Portal
        </p>
      </div>

      {/* Right Login Form Panel */}
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex flex-col items-center text-center lg:hidden">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 border-2 border-amber-400/70 font-display text-2xl font-extrabold text-white shadow-sm">
              M
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">MAAGIC Admin</h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Members of Alumni Association of GIC BBK
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-2 text-navy-900">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-slate-900">
                Administrator Sign In
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Sign in with your authorized MAAGIC administrator credentials.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div className="space-y-1.5">
                <label
                  htmlFor="login-identifier"
                  className="block text-sm font-medium text-slate-700"
                >
                  Admin Email or Username
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin@maagic.org or admin"
                  className={`w-full min-h-[44px] rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy-900/15 focus:border-navy-900 ${
                    fieldErrors.identifier ? 'border-rose-400' : 'border-slate-300'
                  }`}
                />
                {fieldErrors.identifier && (
                  <p className="text-xs font-medium text-rose-600">{fieldErrors.identifier}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter administrator password"
                    className={`w-full min-h-[44px] rounded-lg border bg-white pl-3.5 pr-11 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-navy-900/15 focus:border-navy-900 ${
                      fieldErrors.password ? 'border-rose-400' : 'border-slate-300'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-xs font-medium text-rose-600">{fieldErrors.password}</p>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-navy-900"
                  />
                  <span>Remember me on this device</span>
                </label>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={authLoading}
                icon={Lock}
                className="w-full mt-2"
              >
                {authLoading ? 'Signing In...' : 'Sign In to Admin Panel'}
              </Button>
            </form>

            {/* Isolated Demo Access Helper */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-700">Local Demo Authentication</p>
                <button
                  type="button"
                  onClick={fillDemoCredentials}
                  className="text-xs font-semibold text-navy-800 hover:underline cursor-pointer"
                >
                  Fill Demo Credentials
                </button>
              </div>
              <div className="mt-2 space-y-1 font-mono text-xs text-slate-600">
                <p>
                  Email: <span className="text-slate-900">{DEMO_HINT.email}</span> (or{' '}
                  <span className="text-slate-900">{DEMO_HINT.username}</span>)
                </p>
                <p>
                  Password: <span className="text-slate-900">{DEMO_HINT.password}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <PWAInstallButton />
          </div>
        </div>
      </div>
    </div>
  );
}
