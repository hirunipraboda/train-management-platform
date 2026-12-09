import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Train,
  MapPin,
  Route as RouteIcon,
  CalendarClock,
  Ticket,
  Banknote,
  Users,
  Radio,
  MessageSquare,
  AlertTriangle,
  BarChart3,
  UserCog,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Lock,
} from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';
import { adminService } from '../services/adminService';

const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/trains', label: 'Train Management', icon: Train },
  { to: '/admin/stations', label: 'Station Management', icon: MapPin },
  { to: '/admin/routes', label: 'Route Management', icon: RouteIcon },
  { to: '/admin/schedules', label: 'Schedule Management', icon: CalendarClock },
  { to: '/admin/bookings', label: 'Booking Management', icon: Ticket },
  { to: '/admin/fares', label: 'Fare Management', icon: Banknote },
  { to: '/admin/passengers', label: 'Passenger Management', icon: Users },
  { to: '/admin/tracking', label: 'Live Tracking', icon: Radio },
  { to: '/admin/feedback', label: 'Passenger Feedback', icon: MessageSquare },
  { to: '/admin/issues', label: 'Issue Reports', icon: AlertTriangle },
  { to: '/admin/analytics', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/profile', label: 'Admin Profile', icon: UserCog },
];

const AdminLayout = () => {
  const { admin, logout } = useAdminAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [openIssuesCount, setOpenIssuesCount] = useState(0);
  const profileRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let active = true;
    adminService
      .getOpenIssuesCount()
      .then((count) => {
        if (active) {
          setOpenIssuesCount(count || 0);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const onDocClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [profileMenuOpen]);

  const activeNav =
    NAV_ITEMS.find((item) => location.pathname.startsWith(item.to)) || NAV_ITEMS[0];

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const initials = (admin?.username || admin?.fullName || 'AD').slice(0, 2).toUpperCase();

  const renderNavLinks = (isCollapsed) => (
    <nav aria-label="Admin Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          title={isCollapsed ? label : undefined}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors ${
              isActive
                ? 'bg-[#059669] text-white shadow-sm'
                : 'text-slate-300 hover:bg-white/10 hover:text-white'
            } ${isCollapsed ? 'justify-center px-2' : ''}`
          }
        >
          <Icon className="w-[18px] h-[18px] shrink-0" />
          {!isCollapsed && <span className="truncate">{label}</span>}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA] flex text-[#101D2B]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-[#101D2B] text-white border-r border-slate-800/80 transition-all duration-200 shrink-0 sticky top-0 h-screen ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Train className="w-5 h-5" />
            </span>
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <div className="text-[15px] font-bold tracking-tight text-white truncate">
                  TrainTrack
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  Admin Console
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {renderNavLinks(collapsed)}

        <div className="p-3 border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? 'Logout' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-red-300 hover:bg-red-500/15 hover:text-red-200 transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101D2B]/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-[270px] max-w-[85vw] bg-[#101D2B] text-white flex flex-col h-full z-10 shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#059669] text-white flex items-center justify-center">
                  <Train className="w-5 h-5" />
                </span>
                <div className="leading-tight">
                  <div className="text-[15px] font-bold">TrainTrack</div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                    Admin Console
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderNavLinks(false)}

            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-red-300 hover:bg-red-500/15"
              >
                <LogOut className="w-[18px] h-[18px]" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <span>Admin</span>
                <ChevronRight className="w-3 h-3" />
                <span className="text-[#059669] font-semibold truncate">{activeNav.label}</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-[#101D2B] leading-tight truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-[#101D2B] hover:bg-slate-50 transition-colors"
            >
              <span>Passenger Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <Link
              to="/admin/issues"
              title={`${openIssuesCount} open issue report(s)`}
              className="relative p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#101D2B] hover:bg-slate-50 transition-colors"
            >
              <Bell className="w-4 h-4" />
              {openIssuesCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {openIssuesCount > 99 ? '99+' : openIssuesCount}
                </span>
              )}
            </Link>

            {/* Admin Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
              >
                <span className="w-7 h-7 rounded-full bg-[#101D2B] text-emerald-400 text-xs font-bold flex items-center justify-center">
                  {initials}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-[#101D2B]">
                  {admin?.username || 'Admin'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-500 transition-transform ${
                    profileMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-40">
                  <div className="px-4 py-2.5 border-b border-slate-100">
                    <p className="text-sm font-bold text-[#101D2B] truncate">
                      {admin?.fullName || 'Administrator'}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      @{admin?.username} · {admin?.role}
                    </p>
                  </div>
                  <Link
                    to="/admin/profile"
                    onClick={() => setProfileMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <UserCog className="w-4 h-4 text-slate-400" />
                    <span>Admin Profile &amp; Security</span>
                  </Link>
                  <div className="border-t border-slate-100 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 text-left"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mandatory Default Password Change Popup Modal */}
      {admin?.mustChangePassword && location.pathname !== '/admin/profile' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-pw-required-title"
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-[#101D2B] px-6 py-5 text-white flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Security Action Required
                </p>
                <h2 id="admin-pw-required-title" className="text-base font-bold text-white">
                  Password Change is Mandatory
                </h2>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                You are currently signed in with the initial default administrator password. Changing this password is a{' '}
                <strong className="text-[#101D2B]">must</strong> to protect the TrainTrack Admin Portal.
              </p>
              <p className="text-xs text-slate-500 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5 text-amber-900">
                Your current password will remain unchanged until you update it from Admin Profile &amp; Security.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin/profile')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold shadow-sm transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Change Password Now</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;
