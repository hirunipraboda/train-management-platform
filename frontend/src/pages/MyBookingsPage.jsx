import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import { useAuth } from '../context/AuthContext';
import BookingCard from '../components/booking/BookingCard';
import UpcomingJourneyHighlight from '../components/booking/UpcomingJourneyHighlight';
import CancelBookingModal from '../components/booking/CancelBookingModal';
import {
  Ticket,
  Search,
  RefreshCw,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  XCircle,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const getTodayColomboStr = () => {
  const now = new Date();
  const colombo = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return colombo.toISOString().split('T')[0];
};

const VALID_STATUS_FILTERS = ['ALL', 'CONFIRMED', 'PENDING_PAYMENT', 'CANCELLED'];

const MyBookingsPage = () => {
  const todayStr = useMemo(() => getTodayColomboStr(), []);
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const queryStatus = (searchParams.get('status') || '').toUpperCase();
  const initialStatus = VALID_STATUS_FILTERS.includes(queryStatus) ? queryStatus : 'ALL';

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (VALID_STATUS_FILTERS.includes(queryStatus)) {
      setStatusFilter(queryStatus);
      setPage(1);
    } else if (!searchParams.get('status')) {
      setStatusFilter('ALL');
      setPage(1);
    }
  }, [queryStatus, searchParams]);

  // Cancellation modal state
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [actionNotice, setActionNotice] = useState('');

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (statusFilter !== 'ALL') {
        params.bookingStatus = statusFilter;
      }
      const { items, pagination: meta } = await bookingService.getBookingsPaginated(params);
      setBookings(Array.isArray(items) ? items : []);
      setPagination(meta);
    } catch (err) {
      console.error('Failed to load bookings', err);
      setBookings([]);
      setError('Unable to load your bookings right now.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    if (!authLoading) {
      fetchBookings();
    }
  }, [fetchBookings, authLoading, user?.id]);

  const handleStatusChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
  };

  // Real statistics computed from actual MongoDB booking records
  const stats = useMemo(() => {
    const total = statusFilter === 'ALL' ? (pagination.total ?? bookings.length) : bookings.length;
    const confirmed = bookings.filter((b) => b.bookingStatus === 'CONFIRMED').length;
    const pending = bookings.filter((b) => b.bookingStatus === 'PENDING_PAYMENT').length;
    const cancelled = bookings.filter((b) => b.bookingStatus === 'CANCELLED').length;
    return { total, confirmed, pending, cancelled };
  }, [bookings, pagination.total, statusFilter]);

  // Nearest upcoming confirmed booking based on actual travelDate >= today
  const upcomingBooking = useMemo(() => {
    const upcoming = bookings
      .filter((b) => b.bookingStatus === 'CONFIRMED' && b.travelDate && b.travelDate >= todayStr)
      .sort((a, b) => {
        const dateCmp = (a.travelDate || '').localeCompare(b.travelDate || '');
        if (dateCmp !== 0) return dateCmp;
        return (a.departureTime || '').localeCompare(b.departureTime || '');
      });
    return upcoming[0] || null;
  }, [bookings, todayStr]);

  const filteredBookings = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return bookings.filter((b) => {
      const matchesStatus = statusFilter === 'ALL' || b.bookingStatus === statusFilter;
      const matchesSearch =
        !query ||
        b.bookingReference?.toLowerCase().includes(query) ||
        b.train?.trainName?.toLowerCase().includes(query) ||
        b.originStation?.name?.toLowerCase().includes(query) ||
        b.destinationStation?.name?.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [bookings, statusFilter, searchQuery]);

  const handleConfirmCancel = async (booking) => {
    setCancelling(true);
    setCancelError('');
    try {
      const res = await bookingService.cancelBooking(booking._id);
      const updatedBooking = res.booking;
      setBookings((prev) =>
        prev.map((item) => (item._id === updatedBooking._id ? updatedBooking : item))
      );
      setCancelTarget(null);
      setActionNotice(res.message || `Booking ${booking.bookingReference} cancelled.`);
    } catch (err) {
      setCancelError(err.message || 'Failed to cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  const statCards = [
    {
      id: 'ALL',
      label: 'Total Bookings',
      desc: 'All reservations',
      count: stats.total,
      icon: Ticket,
      iconClass: 'bg-[#101D2B] text-white',
    },
    {
      id: 'CONFIRMED',
      label: 'Confirmed',
      desc: 'Ready for travel',
      count: stats.confirmed,
      icon: CheckCircle2,
      iconClass: 'bg-emerald-50 text-[#059669] border border-emerald-200/80',
    },
    {
      id: 'PENDING_PAYMENT',
      label: 'Pending Payment',
      desc: 'Awaiting settlement',
      count: stats.pending,
      icon: Clock,
      iconClass: 'bg-amber-50 text-amber-700 border border-amber-200/80',
    },
    {
      id: 'CANCELLED',
      label: 'Cancelled',
      desc: 'Released reservations',
      count: stats.cancelled,
      icon: XCircle,
      iconClass: 'bg-red-50 text-red-600 border border-red-200/80',
    },
  ];

  const filterTabs = [
    { id: 'ALL', label: 'All Bookings', count: stats.total },
    { id: 'CONFIRMED', label: 'Confirmed', count: stats.confirmed },
    { id: 'PENDING_PAYMENT', label: 'Pending Payment', count: stats.pending },
    { id: 'CANCELLED', label: 'Cancelled', count: stats.cancelled },
  ];

  return (
    <div className="bg-[#F5F7FA] min-h-screen pb-16">
      {/* 1. Page Header */}
      <header className="bg-white border-b border-slate-200/90 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-[#059669] tracking-wider uppercase">
              <Ticket className="w-3.5 h-3.5 text-[#059669]" />
              <span>TRAVEL MANAGEMENT</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#101D2B] tracking-tight">
              My Bookings
            </h1>
            <p className="text-sm text-[#64748B] leading-relaxed">
              Manage your railway reservations, access your tickets and keep track of your upcoming journeys.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-[#F5F7FA] border border-slate-200 text-xs font-semibold text-[#101D2B]">
              {loading ? 'Syncing...' : `${stats.total} Total ${stats.total === 1 ? 'Booking' : 'Bookings'}`}
            </div>

            <button
              type="button"
              onClick={fetchBookings}
              disabled={loading}
              className="h-10 inline-flex items-center gap-2 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-[#101D2B] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <Link
              to="/routes"
              className="h-10 inline-flex items-center gap-2 bg-[#101D2B] hover:bg-[#192D42] text-white font-bold text-xs px-4 rounded-xl shadow-sm transition-colors"
            >
              <Ticket className="w-4 h-4 text-emerald-400" />
              <span>Book New Journey</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {actionNotice && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-medium flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
              <span>{actionNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionNotice('')}
              className="text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 2. Booking Overview Dashboard */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200/90 p-5 h-24 animate-pulse" />
            ))}
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((card) => {
              const Icon = card.icon;
              const isSelected = statusFilter === card.id;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleStatusChange(card.id)}
                  className={`text-left bg-white rounded-2xl border p-5 shadow-sm transition-all flex items-center gap-4 ${
                    isSelected
                      ? 'border-[#2563EB] ring-2 ring-[#2563EB]/20'
                      : 'border-slate-200/90 hover:border-slate-300'
                  }`}
                >
                  <span className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconClass}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                      {card.label}
                    </span>
                    <span className="text-2xl font-black text-[#101D2B] tabular-nums block">
                      {card.count}
                    </span>
                    <span className="text-[11px] text-[#64748B]">{card.desc}</span>
                  </div>
                </button>
              );
            })}
          </section>
        )}

        {/* 4. Upcoming Journey Highlight */}
        {!loading && !error && <UpcomingJourneyHighlight booking={upcomingBooking} />}

        {/* 3. Booking Filters and Search */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleStatusChange(tab.id)}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full border transition-all ${
                    active
                      ? 'bg-[#101D2B] text-white border-[#101D2B] shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F5F7FA] text-[#101D2B]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 w-full lg:w-96">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by booking reference, train name or station..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search bookings"
                className="w-full h-10 pl-9 pr-3 bg-[#F5F7FA] border border-slate-200 rounded-xl text-xs sm:text-sm text-[#101D2B] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
              />
            </div>

            <button
              type="button"
              onClick={fetchBookings}
              disabled={loading}
              title="Refresh Bookings"
              aria-label="Refresh Bookings"
              className="w-10 h-10 rounded-xl bg-[#F5F7FA] hover:bg-slate-200 border border-slate-200 text-[#101D2B] flex items-center justify-center shrink-0 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </section>

        {/* 8. Content States */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm animate-pulse space-y-4"
              >
                <div className="flex justify-between">
                  <div className="h-5 w-44 bg-slate-200 rounded" />
                  <div className="h-5 w-24 bg-slate-100 rounded-full" />
                </div>
                <div className="h-16 w-full bg-slate-100 rounded-xl" />
                <div className="h-9 w-48 bg-slate-200 rounded-xl" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-5 bg-red-50 border border-red-200 text-red-700 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchBookings}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-red-200 text-xs font-bold text-red-700 hover:bg-red-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center space-y-4 shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#F5F7FA] border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
              <Ticket className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-[#101D2B]">No bookings yet.</h3>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-md mx-auto">
                Your railway reservations will appear here once you make your first booking.
              </p>
            </div>
            <Link
              to="/routes"
              className="inline-flex items-center gap-1.5 bg-[#101D2B] hover:bg-[#192D42] text-white text-xs font-bold px-5 py-2.5 rounded-xl transition-colors"
            >
              <span>Explore Train Routes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3 shadow-sm">
            <h3 className="text-base font-extrabold text-[#101D2B]">
              No matching bookings found.
            </h3>
            <p className="text-xs sm:text-sm text-[#64748B]">
              Try adjusting your status filter or search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('ALL');
                setSearchQuery('');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#101D2B] text-white text-xs font-bold hover:bg-[#192D42] transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => (
              <BookingCard
                key={booking._id}
                booking={booking}
                onRequestCancel={(b) => {
                  setCancelError('');
                  setCancelTarget(b);
                }}
              />
            ))}

            {pagination.totalPages > 1 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 px-5 py-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
                <span>
                  Page <strong className="text-[#101D2B]">{pagination.page}</strong> of{' '}
                  <strong className="text-[#101D2B]">{pagination.totalPages}</strong> ({pagination.total} total{' '}
                  {pagination.total === 1 ? 'booking' : 'bookings'})
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed font-semibold text-[#101D2B]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages || loading}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed font-semibold text-[#101D2B]"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* 7. Cancellation Confirmation Modal */}
      <CancelBookingModal
        booking={cancelTarget}
        cancelling={cancelling}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onClose={() => {
          if (!cancelling) {
            setCancelTarget(null);
            setCancelError('');
          }
        }}
      />
    </div>
  );
};

export default MyBookingsPage;
