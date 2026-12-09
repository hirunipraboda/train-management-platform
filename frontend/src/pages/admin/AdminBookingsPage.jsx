import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import {
  StatusBadge,
  AdminModal,
  ConfirmDialog,
  PaginationBar,
  TableSkeleton,
  EmptyState,
  ToastBanner,
} from '../../components/admin/AdminUi';
import { Search, Eye, XCircle, Ticket } from 'lucide-react';

const AdminBookingsPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [bookingStatus, setBookingStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [travelDate, setTravelDate] = useState('');
  const [page, setPage] = useState(1);

  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getBookings({
        page,
        limit: 15,
        search,
        bookingStatus,
        paymentStatus,
        travelDate,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load bookings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, bookingStatus, paymentStatus, travelDate]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const openDetails = async (booking) => {
    setDetailLoading(true);
    setDetailData({ booking, tickets: [] });
    try {
      const full = await adminService.getBookingDetail(booking._id);
      setDetailData(full);
    } catch (err) {
      showToast(err.message || 'Could not load booking tickets.', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await adminService.cancelBooking(cancelTarget._id);
      showToast(`Cancelled booking ${cancelTarget.bookingReference} and released seats.`);
      setCancelTarget(null);
      setDetailData(null);
      fetchBookings();
    } catch (err) {
      showToast(err.message || 'Failed to cancel booking.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101D2B]">Booking Management</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Inspect reservations, issued e-tickets, payment/refund records, and process authorized cancellations.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Ref, passenger name or email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
        <select
          value={bookingStatus}
          onChange={(e) => {
            setBookingStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Booking Statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PENDING_PAYMENT">Pending Payment</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="EXPIRED">Expired</option>
        </select>
        <select
          value={paymentStatus}
          onChange={(e) => {
            setPaymentStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Payment Statuses</option>
          <option value="PAID">Paid</option>
          <option value="PENDING">Pending</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
        </select>
        <input
          type="date"
          value={travelDate}
          onChange={(e) => {
            setTravelDate(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : items.length === 0 ? (
          <EmptyState title="No bookings found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Passenger</th>
                  <th className="px-4 py-3">Journey</th>
                  <th className="px-4 py-3">Date &amp; Seats</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment / Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((b) => {
                  const primary = b.passengerDetails?.[0];
                  return (
                    <tr key={b._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-bold text-[#101D2B] tabular-nums whitespace-nowrap">
                        {b.bookingReference}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-slate-800">{primary?.name || 'Guest'}</div>
                        <div className="text-slate-400">{primary?.email || '—'}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="font-semibold text-slate-800">{b.train?.trainName || 'Train'}</div>
                        <div className="text-slate-500">
                          {b.originStation?.name} → {b.destinationStation?.name}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                        <div>{b.travelDate}</div>
                        <div className="text-slate-400">
                          {b.passengers} pax · {b.trainClass}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#101D2B] tabular-nums whitespace-nowrap">
                        LKR {(b.totalAmount || 0).toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <StatusBadge value={b.paymentStatus} />
                          <StatusBadge value={b.bookingStatus} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetails(b)}
                            title="View Details & Tickets"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {b.bookingStatus !== 'CANCELLED' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(b)}
                              title="Cancel Booking"
                              className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar meta={meta} onPageChange={setPage} />
      </div>

      {/* Booking Details & Tickets Modal */}
      <AdminModal
        open={Boolean(detailData)}
        onClose={() => setDetailData(null)}
        title={`Booking ${detailData?.booking?.bookingReference || ''}`}
        subtitle="Reservation summary, payment status, and issued tickets"
        maxWidth="max-w-2xl"
      >
        {detailData?.booking && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 uppercase font-semibold">Train</span>
                <p className="font-bold text-[#101D2B] mt-0.5">
                  {detailData.booking.train?.trainNumber} · {detailData.booking.train?.trainName}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 uppercase font-semibold">Travel Date</span>
                <p className="font-bold text-[#101D2B] mt-0.5">{detailData.booking.travelDate}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 uppercase font-semibold">Total Amount</span>
                <p className="font-bold text-[#059669] mt-0.5">
                  LKR {(detailData.booking.totalAmount || 0).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 space-y-1.5">
              <div className="font-bold text-[#101D2B]">Payment &amp; Status (Read-Only Audit Record)</div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge value={detailData.booking.bookingStatus} />
                <StatusBadge value={detailData.booking.paymentStatus} />
                {detailData.booking.paymentId?.transactionId && (
                  <span className="text-slate-500">
                    Txn: <strong>{detailData.booking.paymentId.transactionId}</strong>
                  </span>
                )}
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#101D2B] mb-2 flex items-center gap-1.5">
                <Ticket className="w-3.5 h-3.5 text-[#059669]" />
                <span>Associated Tickets ({detailData.tickets?.length || 0})</span>
              </h4>
              {detailLoading ? (
                <p className="text-slate-400">Loading tickets...</p>
              ) : (detailData.tickets || []).length === 0 ? (
                <p className="text-slate-400">No tickets issued for this booking yet.</p>
              ) : (
                <div className="space-y-2">
                  {detailData.tickets.map((t) => (
                    <div
                      key={t._id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <div>
                        <span className="font-bold text-[#101D2B]">{t.ticketNumber}</span>
                        <span className="text-slate-500 ml-2">
                          {t.passengerName} · Coach {t.coachCode || '—'} · Seat {t.seatNumber || '—'}
                        </span>
                      </div>
                      <StatusBadge value={t.status || 'VALID'} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel Booking ${cancelTarget?.bookingReference}?`}
        message="This executes the transactional cancellation flow, releasing reserved seats and recording an audit log entry. Historical payment records are preserved."
        confirmLabel="Confirm Cancellation"
        tone="danger"
        loading={cancelling}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelTarget(null)}
      />

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminBookingsPage;
