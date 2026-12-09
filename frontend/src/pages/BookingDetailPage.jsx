import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { bookingService } from '../services/bookingService';
import BookingStatusBadge from '../components/booking/BookingStatusBadge';
import CancelBookingModal from '../components/booking/CancelBookingModal';
import {
  Train,
  Calendar,
  Printer,
  CreditCard,
  XCircle,
  ArrowLeft,
  ShieldCheck,
  Ticket,
  AlertCircle,
  Copy,
  Check,
  Users,
  Armchair,
} from 'lucide-react';

const formatLkr = (amount) =>
  `LKR ${Number(amount || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const BookingDetailPage = () => {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [errorNotice, setErrorNotice] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [copied, setCopied] = useState(false);

  // Cancellation modal state
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const fetchBookingAndTickets = useCallback(async () => {
    setLoading(true);
    setErrorNotice('');
    try {
      const data = await bookingService.getBooking(bookingId);
      setBooking(data);

      if (data?._id) {
        setTicketsLoading(true);
        try {
          const tList = await bookingService.getBookingTickets(data._id);
          setTickets(Array.isArray(tList) ? tList : []);
        } catch {
          setTickets([]);
        } finally {
          setTicketsLoading(false);
        }
      }
    } catch (err) {
      console.error('Error loading booking detail', err);
      setErrorNotice(err.message || 'Could not load booking details.');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    fetchBookingAndTickets();
  }, [fetchBookingAndTickets]);

  const handleCopyRef = async () => {
    if (!booking?.bookingReference) return;
    try {
      await navigator.clipboard.writeText(booking.bookingReference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleConfirmCancel = async (targetBooking) => {
    setCancelling(true);
    setCancelError('');
    setSuccessNotice('');

    try {
      const result = await bookingService.cancelBooking(targetBooking._id);
      setBooking(result.booking);
      setShowCancelModal(false);
      setSuccessNotice(result.message || 'Booking cancelled.');

      // Refresh actual ticket records so CANCELLED status is reflected
      try {
        const refreshedTickets = await bookingService.getBookingTickets(targetBooking._id);
        setTickets(Array.isArray(refreshedTickets) ? refreshedTickets : []);
      } catch {
        // Ignore if no tickets
      }
    } catch (err) {
      setCancelError(err.message || 'Failed to cancel booking.');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-[#F5F7FA] min-h-[70vh] py-12 px-4">
        <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
          <div className="h-4 w-40 bg-slate-200 rounded" />
          <div className="h-44 bg-white rounded-2xl border border-slate-200" />
          <div className="h-64 bg-white rounded-2xl border border-slate-200" />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="bg-[#F5F7FA] min-h-[70vh] flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md w-full text-center space-y-4 shadow-sm">
          <h2 className="text-xl font-extrabold text-[#101D2B]">Booking Record Not Found</h2>
          <p className="text-xs text-[#64748B]">
            {errorNotice || 'The requested reservation could not be located.'}
          </p>
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-1.5 bg-[#101D2B] text-white text-xs font-bold px-4 py-2.5 rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to My Bookings</span>
          </Link>
        </div>
      </div>
    );
  }

  const train = booking.train || {};
  const origin = booking.originStation?.name || 'Origin';
  const originCode = booking.originStation?.code || '';
  const destination = booking.destinationStation?.name || 'Destination';
  const destCode = booking.destinationStation?.code || '';
  const isPending = booking.bookingStatus === 'PENDING_PAYMENT';
  const canCancel = booking.bookingStatus !== 'CANCELLED' && booking.bookingStatus !== 'EXPIRED';

  const reservedSeats = Array.isArray(booking.seatIds)
    ? booking.seatIds
        .map((s) => (typeof s === 'object' && s?.seatNumber ? s.seatNumber : null))
        .filter(Boolean)
    : [];

  return (
    <div className="bg-[#F5F7FA] py-8 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <Link to="/my-bookings" className="hover:text-[#101D2B] font-semibold inline-flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>My Bookings</span>
          </Link>
          <span>/</span>
          <span className="font-mono font-bold text-[#101D2B]">{booking.bookingReference}</span>
        </div>

        {/* Status Notification Alerts */}
        {successNotice && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm rounded-2xl flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
            <span>{successNotice}</span>
          </div>
        )}
        {errorNotice && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-2xl flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorNotice}</span>
          </div>
        )}

        {/* Header Card */}
        <section className="bg-[#101D2B] text-white rounded-2xl p-6 sm:p-8 shadow-[0_14px_40px_-14px_rgba(16,29,43,0.25)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 block">
              Reservation Details
            </span>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-black font-mono tracking-tight">
                {booking.bookingReference}
              </h1>
              <button
                type="button"
                onClick={handleCopyRef}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <BookingStatusBadge status={booking.bookingStatus} size="lg" />
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <Train className="w-3.5 h-3.5 text-emerald-400" />
                {train.trainName || 'Train Service'} {train.trainNumber ? `(#${train.trainNumber})` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                {booking.travelDate}
              </span>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span className="text-xs text-slate-400 block">Total Fare</span>
            <span className="text-2xl sm:text-3xl font-black text-emerald-400 tabular-nums">
              {formatLkr(booking.totalAmount)}
            </span>
            <span className="text-[11px] text-slate-300 block mt-0.5">
              Payment: {booking.paymentStatus}
            </span>
          </div>
        </section>

        {/* Journey Card */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-5">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
            Journey Overview
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-[1fr_1.3fr_1fr] gap-5 items-center">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Origin Station
              </span>
              {booking.departureTime && (
                <span className="text-2xl font-black text-[#101D2B] tabular-nums block">
                  {booking.departureTime}
                </span>
              )}
              <span className="text-base font-extrabold text-[#101D2B] block">{origin}</span>
              {originCode && (
                <span className="font-mono text-xs font-semibold text-[#2563EB]">{originCode}</span>
              )}
            </div>

            <div className="flex md:flex-col items-center justify-between md:justify-center gap-2 py-2 md:py-0 border-y md:border-y-0 border-slate-100">
              <span className="text-xs font-bold text-[#101D2B]">
                {train.trainName || 'Train Service'}
              </span>
              <div className="hidden md:flex items-center w-full gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
                <div className="h-[2px] flex-1 bg-slate-200 relative flex items-center justify-center">
                  <span className="bg-white px-2">
                    <Train className="w-4 h-4 text-[#101D2B]" />
                  </span>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-[#059669] shrink-0" />
              </div>
              {booking.route?.duration && (
                <span className="text-xs text-[#64748B]">Duration: {booking.route.duration}</span>
              )}
            </div>

            <div className="md:text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Destination Station
              </span>
              {booking.arrivalTime && (
                <span className="text-2xl font-black text-[#101D2B] tabular-nums block">
                  {booking.arrivalTime}
                </span>
              )}
              <span className="text-base font-extrabold text-[#101D2B] block">{destination}</span>
              {destCode && (
                <span className="font-mono text-xs font-semibold text-[#059669]">{destCode}</span>
              )}
            </div>
          </div>
        </section>

        {/* Passenger & Seat Details + Payment Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Passenger & Seat Details */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Passenger &amp; Seat Details
            </h2>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F5F7FA] border border-slate-200/70">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Travel Class
                </span>
                <span className="font-bold text-[#101D2B] mt-0.5 block">{booking.trainClass} Class</span>
              </div>
              <div className="p-3 rounded-xl bg-[#F5F7FA] border border-slate-200/70">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Passengers
                </span>
                <span className="font-bold text-[#101D2B] inline-flex items-center gap-1 mt-0.5">
                  <Users className="w-3.5 h-3.5 text-[#2563EB]" />
                  {booking.passengers}
                </span>
              </div>
            </div>

            {reservedSeats.length > 0 && (
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#059669] block mb-1">
                  Reserved Seat Numbers
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {reservedSeats.map((seatNum) => (
                    <span
                      key={seatNum}
                      className="inline-flex items-center gap-1 font-mono font-bold px-2.5 py-0.5 rounded-md bg-white border border-emerald-200 text-[#101D2B]"
                    >
                      <Armchair className="w-3 h-3 text-[#059669]" />
                      {seatNum}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Passenger List
              </span>
              {booking.passengerDetails && booking.passengerDetails.length > 0 ? (
                <ul className="space-y-1.5">
                  {booking.passengerDetails.map((p, idx) => (
                    <li
                      key={idx}
                      className="px-3 py-2 rounded-xl bg-[#F5F7FA] border border-slate-200/70 flex items-center justify-between gap-2"
                    >
                      <span className="font-bold text-[#101D2B]">
                        {idx + 1}. {p.name}
                      </span>
                      {p.email && <span className="text-slate-500 truncate">{p.email}</span>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-slate-500">{booking.passengers} passenger(s) on this reservation.</p>
              )}
            </div>
          </section>

          {/* Payment Information (no sensitive card details) */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
              Payment Information
            </h2>

            <div className="rounded-xl border border-slate-200/80 overflow-hidden">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="px-4 py-2.5 text-[#64748B]">Total Fare</td>
                    <td className="px-4 py-2.5 text-right font-extrabold text-[#101D2B] tabular-nums">
                      {formatLkr(booking.totalAmount)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 text-[#64748B]">Payment Status</td>
                    <td className="px-4 py-2.5 text-right font-bold text-[#101D2B]">
                      {booking.paymentStatus}
                    </td>
                  </tr>
                  {booking.paymentId?.paymentReference && (
                    <tr>
                      <td className="px-4 py-2.5 text-[#64748B]">Payment Reference</td>
                      <td className="px-4 py-2.5 text-right font-mono font-bold text-[#101D2B]">
                        {booking.paymentId.paymentReference}
                      </td>
                    </tr>
                  )}
                  {booking.paymentId?.paidAt && (
                    <tr>
                      <td className="px-4 py-2.5 text-[#64748B]">Payment Date</td>
                      <td className="px-4 py-2.5 text-right text-[#101D2B]">
                        {new Date(booking.paymentId.paidAt).toLocaleString()}
                      </td>
                    </tr>
                  )}
                  {booking.refundStatus && booking.refundStatus !== 'NONE' && (
                    <tr className="bg-emerald-50/50">
                      <td className="px-4 py-2.5 font-semibold text-[#059669]">
                        Refund ({booking.refundStatus})
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#059669] tabular-nums">
                        {formatLkr(booking.refundAmount)}
                      </td>
                    </tr>
                  )}
                  <tr>
                    <td className="px-4 py-2.5 text-[#64748B]">Created On</td>
                    <td className="px-4 py-2.5 text-right text-[#101D2B]">
                      {new Date(booking.createdAt).toLocaleString()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Electronic Tickets Section (GET /api/bookings/:id/tickets) */}
        <section id="tickets" className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#101D2B]">Electronic Tickets</h2>
              <p className="text-xs text-[#64748B]">
                Official ticket records issued for this reservation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101D2B] bg-[#F5F7FA] hover:bg-slate-200 border border-slate-200 py-2 px-3.5 rounded-xl transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Summary</span>
            </button>
          </div>

          {ticketsLoading ? (
            <div className="h-24 bg-[#F5F7FA] rounded-xl animate-pulse" />
          ) : tickets.length === 0 ? (
            <div className="p-5 rounded-xl bg-[#F5F7FA] border border-slate-200/80 text-xs text-[#64748B] flex items-center gap-3">
              <Ticket className="w-5 h-5 text-slate-400 shrink-0" />
              <span>
                {isPending
                  ? 'Electronic tickets will be issued once payment is verified.'
                  : 'No electronic ticket records were found for this reservation.'}
              </span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tickets.map((tkt) => (
                <div
                  key={tkt._id || tkt.ticketNumber}
                  className="rounded-xl border border-slate-200 bg-[#F5F7FA] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-black text-[#101D2B] bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                      {tkt.ticketNumber}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        tkt.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                          : 'bg-red-50 text-red-700 border-red-200'
                      }`}
                    >
                      {tkt.status}
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <div className="font-bold text-[#101D2B]">{tkt.passengerName}</div>
                    <div className="text-[#64748B]">
                      {train.trainName || 'Train'} {train.trainNumber ? `(#${train.trainNumber})` : ''} ·{' '}
                      {tkt.trainClass} Class
                    </div>
                    <div className="font-mono text-[#101D2B] font-semibold">
                      Coach {tkt.coachCode} · Seat {tkt.seatNumber}
                    </div>
                    <div className="text-[#64748B]">
                      {tkt.originStation?.name || origin} → {tkt.destinationStation?.name || destination} ({tkt.journeyDate})
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Bottom Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101D2B] bg-white hover:bg-slate-50 border border-slate-200 py-2.5 px-4 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to My Bookings</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {canCancel && (
              <button
                type="button"
                onClick={() => {
                  setCancelError('');
                  setShowCancelModal(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 bg-white hover:bg-red-50 border border-red-200 py-2.5 px-4 rounded-xl transition-colors"
              >
                <XCircle className="w-4 h-4" />
                <span>Cancel Booking</span>
              </button>
            )}

            {isPending && (
              <Link
                to={`/payment/${booking._id}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 py-2.5 px-4 rounded-xl shadow-sm transition-colors"
              >
                <CreditCard className="w-4 h-4" />
                <span>Complete Payment ({formatLkr(booking.totalAmount)})</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Cancellation Confirmation Modal */}
      <CancelBookingModal
        booking={showCancelModal ? booking : null}
        cancelling={cancelling}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onClose={() => {
          if (!cancelling) {
            setShowCancelModal(false);
            setCancelError('');
          }
        }}
      />
    </div>
  );
};

export default BookingDetailPage;
