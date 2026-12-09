import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import {
  StatusBadge,
  HorizontalBarChart,
  VerticalBarChart,
} from '../../components/admin/AdminUi';
import {
  Users,
  Train,
  MapPin,
  Route as RouteIcon,
  CalendarClock,
  Ticket,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  Star,
} from 'lucide-react';

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getDashboard();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-center justify-between gap-4">
        <p className="text-sm font-medium text-red-700">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const charts = data?.charts || {};
  const recent = data?.recentActivity || {};

  const kpiCards = [
    { label: 'Registered Passengers', value: stats.totalPassengers, icon: Users, color: 'text-[#2563EB] bg-blue-50', to: '/admin/passengers' },
    { label: 'Total Trains', value: stats.totalTrains, icon: Train, color: 'text-[#101D2B] bg-slate-100', to: '/admin/trains' },
    { label: 'Total Stations', value: stats.totalStations, icon: MapPin, color: 'text-[#059669] bg-emerald-50', to: '/admin/stations' },
    { label: 'Total Routes', value: stats.totalRoutes, icon: RouteIcon, color: 'text-[#2563EB] bg-blue-50', to: '/admin/routes' },
    { label: 'Total Schedules', value: stats.totalSchedules, icon: CalendarClock, color: 'text-[#101D2B] bg-slate-100', to: '/admin/schedules' },
    { label: 'Total Bookings', value: stats.totalBookings, icon: Ticket, color: 'text-[#2563EB] bg-blue-50', to: '/admin/bookings' },
    { label: 'Confirmed Bookings', value: stats.confirmedBookings, icon: CheckCircle2, color: 'text-[#059669] bg-emerald-50', to: '/admin/bookings' },
    { label: 'Pending Payments', value: stats.pendingPayments, icon: Clock, color: 'text-amber-600 bg-amber-50', to: '/admin/bookings' },
    { label: 'Cancelled Bookings', value: stats.cancelledBookings, icon: XCircle, color: 'text-red-600 bg-red-50', to: '/admin/bookings' },
    { label: 'Open Issue Reports', value: stats.openIssueReports, icon: AlertTriangle, color: 'text-red-600 bg-red-50', to: '/admin/issues' },
  ];

  const ratingBars = [5, 4, 3, 2, 1].map((r) => {
    const match = (charts.feedbackRatingDistribution || []).find((x) => x.rating === r);
    return { label: `${r} Star${r > 1 ? 's' : ''}`, count: match ? match.count : 0 };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Operations Overview</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Live metrics aggregated directly from MongoDB railway collections.
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* 10 Live KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpiCards.map(({ label, value, icon: Icon, color, to }) => (
          <Link
            key={label}
            to={to}
            className="bg-white rounded-2xl border border-slate-200/90 p-4 hover:border-[#059669]/40 hover:shadow-md transition-all flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-[18px] h-[18px]" />
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
            </div>
            <div>
              <div className="text-2xl font-bold text-[#101D2B] tabular-nums">
                {(value ?? 0).toLocaleString()}
              </div>
              <div className="text-xs font-medium text-slate-500 mt-0.5">{label}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* 6 Real-Data Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <h3 className="text-sm font-bold text-[#101D2B]">Booking Trends Over Time</h3>
          <p className="text-xs text-slate-500 mb-3">Daily reservation volume</p>
          <VerticalBarChart
            data={charts.bookingTrends}
            labelKey="date"
            valueKey="count"
            color="#2563EB"
            emptyText="No booking history recorded yet"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <h3 className="text-sm font-bold text-[#101D2B]">Booking Status Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Breakdown by current booking state</p>
          <HorizontalBarChart
            data={charts.bookingStatusDistribution}
            labelKey="status"
            valueKey="count"
            color="#059669"
            emptyText="No bookings recorded yet"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <h3 className="text-sm font-bold text-[#101D2B]">Passenger Registration Trends</h3>
          <p className="text-xs text-slate-500 mb-3">New passenger accounts by date</p>
          <VerticalBarChart
            data={charts.passengerTrends}
            labelKey="date"
            valueKey="count"
            color="#059669"
            emptyText="No passenger registrations yet"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <h3 className="text-sm font-bold text-[#101D2B]">Most Frequently Booked Routes</h3>
          <p className="text-xs text-slate-500 mb-4">Top corridors by reservation count</p>
          <HorizontalBarChart
            data={charts.popularRoutes}
            labelKey="routeLabel"
            valueKey="bookings"
            color="#101D2B"
            emptyText="No booked routes yet"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <h3 className="text-sm font-bold text-[#101D2B]">Passenger Feedback Ratings</h3>
          <p className="text-xs text-slate-500 mb-4">Distribution across 1–5 star reviews</p>
          <HorizontalBarChart
            data={ratingBars}
            labelKey="label"
            valueKey="count"
            color="#F59E0B"
            emptyText="No feedback submitted yet"
          />
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
          <h3 className="text-sm font-bold text-[#101D2B]">Reported Issue Categories</h3>
          <p className="text-xs text-slate-500 mb-4">Incidents grouped by issue type</p>
          <HorizontalBarChart
            data={charts.issueCategories}
            labelKey="category"
            valueKey="count"
            color="#DC2626"
            emptyText="No issue reports submitted yet"
          />
        </div>
      </div>

      {/* 4 Recent Activity Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Bookings */}
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101D2B]">Recent Bookings</h3>
            <Link to="/admin/bookings" className="text-xs font-semibold text-[#059669] hover:underline">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(recent.bookings || []).length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No bookings found.</p>
            ) : (
              recent.bookings.map((b) => (
                <div key={b._id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#101D2B] truncate">
                      {b.bookingReference} · {b.train?.trainName || 'Train'}
                    </p>
                    <p className="text-slate-500 truncate">
                      {b.originStation?.name || 'Origin'} → {b.destinationStation?.name || 'Dest'} · {b.travelDate}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <StatusBadge value={b.bookingStatus} />
                    <div className="font-semibold text-slate-700 tabular-nums">
                      LKR {(b.totalAmount || 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Passenger Registrations */}
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101D2B]">Recent Passenger Registrations</h3>
            <Link to="/admin/passengers" className="text-xs font-semibold text-[#059669] hover:underline">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(recent.passengers || []).length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No registered passengers yet.</p>
            ) : (
              recent.passengers.map((p) => (
                <div key={p._id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#101D2B] truncate">{p.fullName}</p>
                    <p className="text-slate-500 truncate">{p.email}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <StatusBadge value={p.status || 'ACTIVE'} />
                    <div className="text-slate-400">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recently Submitted Feedback */}
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101D2B]">Recent Passenger Feedback</h3>
            <Link to="/admin/feedback" className="text-xs font-semibold text-[#059669] hover:underline">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(recent.feedback || []).length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No feedback submitted yet.</p>
            ) : (
              recent.feedback.map((f) => (
                <div key={f._id} className="px-5 py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#101D2B] truncate">
                      {f.trainId?.trainName || 'Train Service'}
                    </p>
                    <p className="text-slate-500 line-clamp-1 mt-0.5">
                      {f.comment || 'No comment provided'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-bold shrink-0">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {f.rating}/5
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Newly Reported Issues */}
        <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#101D2B]">Newly Reported Issues</h3>
            <Link to="/admin/issues" className="text-xs font-semibold text-[#059669] hover:underline">
              View all →
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(recent.issues || []).length === 0 ? (
              <p className="p-5 text-xs text-slate-400">No issues reported yet.</p>
            ) : (
              recent.issues.map((issue) => (
                <div key={issue._id} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-[#101D2B] truncate">
                      {issue.reportId} · {String(issue.issueType || '').replace(/_/g, ' ')}
                    </p>
                    <p className="text-slate-500 truncate">{issue.description}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <StatusBadge value={issue.severity} />
                    <StatusBadge value={issue.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
