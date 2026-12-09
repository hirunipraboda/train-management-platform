import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useOptionalAdminAuth } from '../context/AdminAuthContext';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Train } from 'lucide-react';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LoginPage = () => {
  const { login, logout, isAuthenticated, sessionNotice, clearSessionNotice } = useAuth();
  const adminAuth = useOptionalAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  useEffect(() => {
    return () => {
      if (sessionNotice) {
        clearSessionNotice();
      }
    };
  }, [sessionNotice, clearSessionNotice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedIdentifier = email.trim();
    if (!trimmedIdentifier || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      // Non-email identifier (e.g. admin username) routes directly to administrator authentication
      if (!EMAIL_PATTERN.test(trimmedIdentifier) && adminAuth?.login) {
        await adminAuth.login({ username: trimmedIdentifier, password });
        navigate('/admin/dashboard', { replace: true });
        return;
      }

      const signedInUser = await login({ email: trimmedIdentifier, password });
      if (signedInUser?.role === 'ADMIN' && adminAuth?.login) {
        await adminAuth.login({ username: trimmedIdentifier, password });
        await logout().catch(() => {});
        navigate('/admin/dashboard', { replace: true });
        return;
      }

      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F5F7FA] flex items-center justify-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-[440px]">
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-lg shadow-slate-900/5 overflow-hidden">
          {/* Header Banner */}
          <div className="bg-[#101D2B] px-7 py-7 text-white">
            <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-3">
              <Train className="w-4 h-4" />
              <span>TrainTrack Passenger Account</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Welcome back</h1>
            <p className="text-sm text-slate-300 mt-1">
              Sign in to manage your Sri Lanka Railways bookings and tickets.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-7 space-y-5" noValidate>
            {sessionNotice && !error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{sessionNotice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                Email address or username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-email"
                  type="text"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com or admin username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-[#101D2B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#059669]/25 focus:border-[#059669] transition-colors"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm text-[#101D2B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#059669]/25 focus:border-[#059669] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 h-11 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-sm hover:shadow transition-all"
            >
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="pt-2 text-center text-sm text-slate-600 border-t border-slate-100">
              New to TrainTrack?{' '}
              <Link
                to="/register"
                state={{ from: redirectTo }}
                className="font-semibold text-[#059669] hover:text-[#047857] transition-colors"
              >
                Create an account
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
