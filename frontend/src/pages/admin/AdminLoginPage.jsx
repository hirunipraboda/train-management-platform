import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { ShieldCheck, User, Lock, Eye, EyeOff, AlertCircle, ArrowRight, Train } from 'lucide-react';

const AdminLoginPage = () => {
  const { login, isAdminAuthenticated, sessionNotice, clearSessionNotice } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/admin/dashboard';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAdminAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAdminAuthenticated, navigate, redirectTo]);

  useEffect(() => {
    return () => {
      if (sessionNotice) clearSessionNotice();
    };
  }, [sessionNotice, clearSessionNotice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Please enter your administrator username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ username: username.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Administrator authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101D2B] flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(5,150,105,0.18),transparent_50%),radial-gradient(circle_at_bottom_left,rgba(37,99,235,0.15),transparent_50%)]"
      />

      <div className="w-full max-w-[430px] relative z-10">
        <div className="flex items-center justify-center gap-2.5 mb-7">
          <span className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shadow-lg shadow-emerald-950/50">
            <Train className="w-5 h-5" />
          </span>
          <div className="leading-tight">
            <div className="text-lg font-bold text-white tracking-tight">TrainTrack Sri Lanka</div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Railway Administration Console
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/20 shadow-2xl overflow-hidden">
          <div className="px-7 py-6 border-b border-slate-100 bg-slate-50/70">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Restricted Access</span>
            </div>
            <h1 className="text-xl font-bold text-[#101D2B] mt-1">Administrator Sign In</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Authorized Sri Lanka Railways management personnel only.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-7 space-y-5" noValidate>
            {sessionNotice && !error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{sessionNotice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="admin-username" className="block text-sm font-medium text-slate-700 mb-1.5">
                Administrator Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm text-[#101D2B] focus:outline-none focus:ring-2 focus:ring-[#059669]/25 focus:border-[#059669]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm text-[#101D2B] focus:outline-none focus:ring-2 focus:ring-[#059669]/25 focus:border-[#059669]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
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
              className="w-full h-11 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:opacity-60 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              <span>{submitting ? 'Authenticating...' : 'Sign In to Admin Portal'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>

            <div className="pt-3 border-t border-slate-100 text-center">
              <Link
                to="/"
                className="text-xs font-medium text-slate-500 hover:text-[#101D2B] transition-colors"
              >
                ← Return to TrainTrack Passenger Website
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
