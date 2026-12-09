import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Mail,
  Phone,
  Calendar,
  Ticket,
  Briefcase,
  LogOut,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const ProfilePage = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Active Member';

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F5F7FA] py-10 sm:py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Header Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="bg-[#101D2B] px-6 sm:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="w-16 h-16 rounded-full object-cover border-2 border-emerald-400/80 shadow-md"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#059669] border-2 border-emerald-300/60 text-white font-bold text-xl flex items-center justify-center shadow-md shrink-0">
                  {getInitials(user?.fullName)}
                </div>
              )}
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Passenger</span>
                </div>
                <h1 className="text-2xl font-bold text-white tracking-tight mt-0.5">
                  {user?.fullName}
                </h1>
                <p className="text-sm text-slate-300">{user?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-medium transition-colors self-start sm:self-center"
            >
              <LogOut className="w-4 h-4 text-emerald-400" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-4 border-b border-slate-100">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Mail className="w-3.5 h-3.5 text-[#059669]" />
                <span>Email Address</span>
              </div>
              <p className="text-sm font-semibold text-[#101D2B] mt-1.5 break-all">
                {user?.email}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Phone className="w-3.5 h-3.5 text-[#059669]" />
                <span>Phone Number</span>
              </div>
              <p className="text-sm font-semibold text-[#101D2B] mt-1.5">
                {user?.phone || 'Not provided'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Calendar className="w-3.5 h-3.5 text-[#059669]" />
                <span>Member Since</span>
              </div>
              <p className="text-sm font-semibold text-[#101D2B] mt-1.5">{memberSince}</p>
            </div>
          </div>

          {/* Quick Account Navigation */}
          <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to="/my-bookings"
              className="group p-5 rounded-xl border border-slate-200 hover:border-[#059669]/50 hover:bg-emerald-50/30 transition-all flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-[#101D2B] text-emerald-400 flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#101D2B]">My Bookings</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    View upcoming and past railway reservations
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#059669] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>

            <Link
              to="/my-bookings?status=CONFIRMED"
              className="group p-5 rounded-xl border border-slate-200 hover:border-[#059669]/50 hover:bg-emerald-50/30 transition-all flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5">
                <span className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0">
                  <Ticket className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[#101D2B]">My Tickets</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Access your confirmed e-tickets and seat details
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#059669] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
