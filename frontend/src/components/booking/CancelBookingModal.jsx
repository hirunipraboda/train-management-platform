import React from 'react';
import { X, AlertTriangle, Loader2, Train } from 'lucide-react';

const CancelBookingModal = ({
  booking,
  cancelling = false,
  error = '',
  onConfirm,
  onClose,
}) => {
  if (!booking) return null;

  const train = booking.train || {};
  const origin = booking.originStation?.name || 'Origin';
  const destination = booking.destinationStation?.name || 'Destination';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101D2B]/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-red-50 text-red-600 border border-red-200 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </span>
            <h3 className="text-base font-extrabold text-[#101D2B]">
              Cancel Booking?
            </h3>
          </div>
          <button
            type="button"
            disabled={cancelling}
            onClick={onClose}
            aria-label="Close cancellation modal"
            className="w-8 h-8 rounded-lg bg-[#F5F7FA] hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="rounded-xl bg-[#F5F7FA] border border-slate-200/80 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Booking Reference</span>
              <span className="font-mono font-black text-[#101D2B]">{booking.bookingReference}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Train</span>
              <span className="font-bold text-[#101D2B] inline-flex items-center gap-1">
                <Train className="w-3.5 h-3.5 text-[#059669]" />
                {train.trainName || 'Train Service'} {train.trainNumber ? `(#${train.trainNumber})` : ''}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Route &amp; Date</span>
              <span className="font-semibold text-[#101D2B]">
                {origin} → {destination} ({booking.travelDate})
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            Cancelling this reservation will release any reserved seats and invalidate issued tickets for this booking. Refund eligibility and amounts are determined by the railway cancellation policy upon processing.
          </p>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={cancelling}
              onClick={onClose}
              className="h-10 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-[#101D2B] transition-colors"
            >
              Keep Booking
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={() => onConfirm(booking)}
              className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              {cancelling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{cancelling ? 'Cancelling...' : 'Confirm Cancellation'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CancelBookingModal;
