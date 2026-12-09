import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  User,
  Briefcase,
  Ticket,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getFirstName = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts[0] || 'Account';
};

const Navbar = () => {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  // Close dropdown on route change
  useEffect(() => {
    setDropdownOpen(false);
  }, [location.pathname, location.search]);

  // Close dropdown when clicking outside or pressing Escape
  useEffect(() => {
    if (!dropdownOpen) return undefined;

    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const handleSignOut = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 rounded-full text-[14px] leading-none transition-colors whitespace-nowrap shrink-0 ${
      isActive
        ? 'px-3.5 py-2 font-semibold bg-[#101D2B] text-white shadow-sm'
        : 'px-3 py-2 font-medium text-slate-600 hover:text-[#101D2B] hover:bg-white/80'
    }`;

  return (
    <header className="w-full bg-white border-b border-slate-200/90 sticky top-0 z-50">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-5 h-[68px] flex items-center justify-between gap-3">
        {/* Brand Identity */}
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
        >
          <div className="w-9 h-9 rounded-xl bg-[#101D2B] border border-slate-800 flex items-center justify-center shadow-sm transition-transform duration-150 group-hover:scale-[1.02]">
            {/* Crisp Line Train Icon */}
            <svg
              className="w-5 h-5 text-emerald-400"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="6" y="3" width="12" height="14" rx="3" />
              <path d="M6 11h12" />
              <circle cx="9.5" cy="14" r="0.8" fill="currentColor" stroke="none" />
              <circle cx="14.5" cy="14" r="0.8" fill="currentColor" stroke="none" />
              <path d="M9 17l-2.5 4" />
              <path d="M15 17l2.5 4" />
              <path d="M8 19.5h8" />
            </svg>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[17px] font-bold tracking-tight text-[#101D2B]">
              TrainTrack
            </span>
            <span className="text-[10px] font-semibold tracking-wider uppercase text-emerald-700 mt-0.5">
              Sri Lanka Railways
            </span>
          </div>
        </Link>

        {/* Center Round-Line Navigation Track */}
        <nav
          aria-label="Primary Navigation"
          className="hidden xl:flex items-center gap-0.5 px-1.5 py-1 rounded-full border border-slate-200/90 bg-slate-50/70"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/routes" className={navLinkClass}>
            Routes &amp; Schedules
          </NavLink>
          <NavLink to="/fare-calculator" className={navLinkClass}>
            Fare Calculator
          </NavLink>
          <NavLink to="/report-issue" className={navLinkClass}>
            Report Issue
          </NavLink>
          <NavLink to="/feedback" className={navLinkClass}>
            Feedback
          </NavLink>
          <NavLink to="/my-bookings" className={navLinkClass}>
            My Bookings
          </NavLink>
        </nav>

        {/* Right Status & Authentication Area */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Live Service Status Pill */}
          <div className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 text-emerald-800 text-xs font-medium whitespace-nowrap tabular-nums shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <span>24 Services Active</span>
          </div>

          {loading ? (
            <div
              aria-hidden="true"
              className="h-9 w-24 rounded-xl bg-slate-100 animate-pulse"
            />
          ) : isAuthenticated && user ? (
            /* Authenticated User Profile Control & Dropdown */
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setDropdownOpen((prev) => !prev)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                aria-label="Open account menu"
                className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 sm:pr-3 py-1.5 rounded-full border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#059669]/30 ${
                  dropdownOpen
                    ? 'border-[#101D2B]/30 bg-slate-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/80'
                }`}
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <span className="w-7 h-7 rounded-full bg-[#101D2B] text-white text-xs font-semibold flex items-center justify-center shrink-0 tracking-tight">
                    {getInitials(user.fullName)}
                  </span>
                )}

                <span className="hidden sm:inline text-[13.5px] font-semibold text-[#101D2B] max-w-[120px] truncate">
                  {getFirstName(user.fullName)}
                </span>

                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 shrink-0 ${
                    dropdownOpen ? 'rotate-180 text-[#101D2B]' : ''
                  }`}
                />
              </button>

              {/* Profile Dropdown Menu */}
              {dropdownOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-[240px] max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-slate-900/10 py-1.5 z-50 transition-all duration-150"
                >
                  {/* User Identity Header */}
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-sm font-semibold text-[#101D2B] truncate">
                      {user.fullName}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {user.email}
                    </p>
                  </div>

                  {/* Account Navigation Items */}
                  <div className="py-1">
                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#101D2B] transition-colors"
                    >
                      <User className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Profile Overview</span>
                    </Link>

                    <Link
                      to="/my-bookings"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#101D2B] transition-colors"
                    >
                      <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>My Bookings</span>
                    </Link>

                    <Link
                      to="/my-bookings?status=CONFIRMED"
                      role="menuitem"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-[#101D2B] transition-colors"
                    >
                      <Ticket className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>My Tickets</span>
                    </Link>
                  </div>

                  {/* Divider & Sign Out */}
                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50/80 transition-colors text-left"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Unauthenticated User – Sign In & Sign Up Actions */
            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link
                to="/login"
                className="inline-flex items-center justify-center h-9 px-3 sm:px-4 rounded-xl bg-transparent text-[#101D2B] hover:bg-slate-100 text-[13px] sm:text-[14px] font-semibold leading-none transition-colors whitespace-nowrap"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center h-9 px-3.5 sm:px-4 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-[13px] sm:text-[14px] font-semibold leading-none shadow-sm hover:shadow hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 whitespace-nowrap"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Navigation Strip */}
      <div className="flex xl:hidden max-w-[1280px] mx-auto px-4 sm:px-5 py-2 border-t border-slate-200/70 bg-slate-50/50 overflow-x-auto gap-1 no-scrollbar">
        <NavLink to="/" end className={navLinkClass}>
          Home
        </NavLink>
        <NavLink to="/routes" className={navLinkClass}>
          Routes &amp; Schedules
        </NavLink>
        <NavLink to="/fare-calculator" className={navLinkClass}>
          Fare Calculator
        </NavLink>
        <NavLink to="/report-issue" className={navLinkClass}>
          Report Issue
        </NavLink>
        <NavLink to="/feedback" className={navLinkClass}>
          Feedback
        </NavLink>
        <NavLink to="/my-bookings" className={navLinkClass}>
          My Bookings
        </NavLink>
      </div>
    </header>
  );
};

export default Navbar;
