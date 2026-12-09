import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { adminService } from '../../services/adminService';
import { ToastBanner } from '../../components/admin/AdminUi';
import { ShieldCheck, Lock, LogOut, Activity, AlertCircle } from 'lucide-react';

const AdminProfilePage = () => {
  const { admin, changePassword, logout } = useAdminAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    adminService
      .getAuditLogs({ page: 1, limit: 10 })
      .then((res) => setAuditLogs(res.items || []))
      .catch(() => {});
  }, []);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!currentPassword || !newPassword) {
      setError('Current password and new password are required.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setToast({ message: 'Administrator password updated successfully.', type: 'success' });
    } catch (err) {
      setError(err.message || 'Unable to update password.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Account Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        <div className="bg-[#101D2B] px-6 py-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="w-14 h-14 rounded-2xl bg-[#059669] text-white font-bold text-xl flex items-center justify-center">
              {(admin?.username || 'AD').slice(0, 2).toUpperCase()}
            </span>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>System Administrator</span>
              </div>
              <h2 className="text-xl font-bold mt-0.5">{admin?.fullName}</h2>
              <p className="text-xs text-slate-300">
                Username: <strong>@{admin?.username}</strong> · {admin?.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-xs font-semibold text-white self-start sm:self-center"
          >
            <LogOut className="w-4 h-4 text-emerald-400" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Change Password Form */}
        <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#059669]" />
            <h3 className="text-sm font-bold text-[#101D2B]">Change Administrator Password</h3>
          </div>

          {admin?.mustChangePassword && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-xs font-medium text-amber-950"
            >
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Mandatory Password Change:</strong> You are using the initial default administrator password. Please update it to a new password of at least 8 characters to dismiss the security lock.
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Password *
              </label>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                New Password *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm New Password *
              </label>
              <input
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

      {/* Recent Admin Audit Log */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#2563EB]" />
          <h3 className="text-sm font-bold text-[#101D2B]">Recent Administrative Audit Log</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {auditLogs.length === 0 ? (
            <p className="p-6 text-xs text-slate-400">No audit entries recorded yet.</p>
          ) : (
            auditLogs.map((log) => (
              <div key={log._id} className="px-6 py-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-bold text-[#101D2B]">{log.action}</span>
                  <span className="text-slate-500 ml-2">{log.summary}</span>
                </div>
                <span className="text-slate-400 whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminProfilePage;
