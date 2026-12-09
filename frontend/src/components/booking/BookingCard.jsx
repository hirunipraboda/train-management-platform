import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Train,
  Calendar,
  Clock,
  Users,
  CreditCard,
  Eye,
  Ticket,
  XCircle,
  Copy,
  Check,
} from 'lucide-react';
import BookingStatusBadge from './BookingStatusBadge';

const formatLkr = (amount) =>
  `LKR ${Number(amount || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const BookingCard = ({ booking, onRequestCancel }) => {
  const [copied, setCopied] = useState(false);

  const train = booking.train || {};
  const origin = booking.originStation?.name || 'Origin';
  const originCode = booking.originStation?.code || '';
  const destination = booking.destinationStation?.name || 'Destination';
  const destCode = booking.destinationStation?.code || '';
  const duration = booking.route?.duration || '';

  const isPending = booking.bookingStatus === 'PENDING_PAYMENT';
  const canCancel = booking.bookingStatus !== 'CANCELLED' && booking.bookingStatus !== 'EXPIRED';

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(booking.bookingReference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_6px_24px_-10px_rgba(16,29,43,0.08)] hover:border-slate-300 hover:shadow-[0_12px_32px_-12px_rgba(16,29,43,0.12)] transition-all overflow-hidden">
      {/* A. Booking Header */}
      <div className="bg-[#F5F7FA] border-b border-slate-200/80 px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#101D2B] text-white flex items-center justify-center shrink-0">
            <Train className="w-5 h-5 text-emerald-400" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-sm sm:text-base text-[#101D2B] truncate">
                {train.trainName || 'Train Service'}
              </h3>
              {train.trainNumber && (
                <span className="font-mono text-[11px] font-bold text-slate-600 bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                  #{train.trainNumber}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="font-mono text-xs font-extrabold text-[#2563EB]">
                {booking.bookingReference}
              </span>
              <button
                type="button"
                onClick={handleCopyRef}
                title="Copy booking reference"
                aria-label="Copy booking reference"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[#101D2B] transition-colors"
              >
                {copied ? <Check className="w-3 h-3 text-[#059669]" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>
        </div>

        <BookingStatusBadge status={booking.bookingStatus} />
      </div>

      {/* B. Journey Information Timeline */}
      <div className="p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.3fr_1fr] gap-4 items-center">
          {/* Departure */}
          <div className="flex md:block items-baseline justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Departure
              </span>
              {booking.departureTime && (
                <span className="text-xl sm:text-2xl font-black text-[#101D2B] tabular-nums block">
                  {booking.departureTime}
                </span>
              )}
              <span className="text-sm font-bold text-[#101D2B] block">{origin}</span>
            </div>
            <div className="text-right md:text-left mt-1 flex md:inline-flex items-center gap-2">
              {originCode && (
                <span className="font-mono text-[11px] font-semibold text-[#2563EB] bg-blue-50 px-1.5 py-0.5 rounded">
                  {originCode}
                </span>
              )}
              <span className="text-xs text-slate-500">{booking.travelDate}</span>
            </div>
          </div>

          {/* Center Railway Line */}
          <div className="flex md:flex-col items-center justify-between md:justify-center gap-2 py-2 md:py-0 border-y md:border-y-0 border-slate-100">
            {duration && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#101D2B]">
                <Clock className="w-3.5 h-3.5 text-[#059669]" />
                {duration}
              </span>
            )}
            <div className="hidden md:flex items-center w-full gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shrink-0" />
              <div className="h-[2px] flex-1 bg-slate-200 relative flex items-center justify-center">
                <span className="bg-white px-2">
                  <Train className="w-3.5 h-3.5 text-[#101D2B]" />
                </span>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-[#059669] shrink-0" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">
              {booking.trainClass} Class
            </span>
          </div>

          {/* Arrival */}
          <div className="flex md:block items-baseline justify-between gap-2 md:text-right">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Arrival
              </span>
              {booking.arrivalTime && (
                <span className="text-xl sm:text-2xl font-black text-[#101D2B] tabular-nums block">
                  {booking.arrivalTime}
                </span>
              )}
              <span className="text-sm font-bold text-[#101D2B] block">{destination}</span>
            </div>
            {destCode && (
              <span className="font-mono text-[11px] font-semibold text-[#059669] bg-emerald-50 px-1.5 py-0.5 rounded inline-block mt-1">
                {destCode}
              </span>
            )}
          </div>
        </div>

        {/* C. Booking Details Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200/70 text-xs">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Passengers
            </span>
            <span className="font-bold text-[#101D2B] inline-flex items-center gap-1 mt-0.5">
              <Users className="w-3.5 h-3.5 text-[#2563EB]" />
              {booking.passengers} {booking.passengers === 1 ? 'Passenger' : 'Passengers'}
            </span>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Total Fare
            </span>
            <span className="font-extrabold text-[#101D2B] tabular-nums block mt-0.5">
              {formatLkr(booking.totalAmount)}
            </span>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Payment Status
            </span>
            <span className="font-bold text-[#101D2B] block mt-0.5">{booking.paymentStatus}</span>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Booked On
            </span>
            <span className="font-semibold text-slate-600 inline-flex items-center gap-1 mt-0.5">
              <Calendar className="w-3 h-3 text-slate-400" />
              {booking.createdAt ? new Date(booking.createdAt).toLocaleDateString() : '—'}
            </span>
          </div>
        </div>

        {/* D. Booking Actions */}
        <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/my-bookings/${booking._id}`}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-[#101D2B] hover:bg-[#192D42] text-white text-xs font-bold transition-colors"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>View Details</span>
            </Link>

            <Link
              to={`/my-bookings/${booking._id}#tickets`}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition-colors"
            >
              <Ticket className="w-3.5 h-3.5" />
              <span>View Ticket</span>
            </Link>

            <button
              type="button"
              onClick={handleCopyRef}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-[#F5F7FA] hover:bg-slate-200 text-[#101D2B] border border-slate-200 text-xs font-semibold transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Reference'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {isPending && (
              <Link
                to={`/payment/${booking._id}`}
                className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition-colors"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Complete Payment</span>
              </Link>
            )}

            {canCancel && onRequestCancel && (
              <button
                type="button"
                onClick={() => onRequestCancel(booking)}
                className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-bold transition-colors"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancel Booking</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default BookingCard;
