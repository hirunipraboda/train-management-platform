import React from 'react';
import { Link } from 'react-router-dom';
import { Train, Calendar, Clock, Ticket, ArrowRight } from 'lucide-react';
import BookingStatusBadge from './BookingStatusBadge';

const UpcomingJourneyHighlight = ({ booking }) => {
  if (!booking) {
    return (
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="w-11 h-11 rounded-xl bg-[#F5F7FA] border border-slate-200 text-[#059669] flex items-center justify-center shrink-0">
            <Train className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#101D2B]">
              No Upcoming Confirmed Journeys
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Once you have a confirmed upcoming reservation, your next departure will appear here.
            </p>
          </div>
        </div>
        <Link
          to="/routes"
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#101D2B] hover:bg-[#192D42] text-white text-xs font-bold transition-colors shrink-0"
        >
          <span>Explore Train Routes</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </section>
    );
  }

  const train = booking.train || {};
  const origin = booking.originStation?.name || 'Origin';
  const originCode = booking.originStation?.code || '';
  const destination = booking.destinationStation?.name || 'Destination';
  const destCode = booking.destinationStation?.code || '';

  return (
    <section className="bg-[#101D2B] text-white rounded-2xl p-6 sm:p-7 shadow-[0_14px_40px_-14px_rgba(16,29,43,0.28)] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Your Upcoming Journey
          </span>
          <span className="font-mono text-xs font-bold bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-md">
            {booking.bookingReference}
          </span>
        </div>
        <BookingStatusBadge status={booking.bookingStatus} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.4fr_1fr] gap-5 items-center">
        <div>
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
            Origin
          </span>
          <span className="text-xl sm:text-2xl font-black text-white block">{origin}</span>
          {originCode && (
            <span className="font-mono text-xs text-emerald-400">{originCode}</span>
          )}
        </div>

        <div className="flex flex-col items-center justify-center gap-2 py-2 border-y md:border-y-0 border-white/10">
          <div className="text-xs font-bold text-slate-200">
            {train.trainName || 'Train Service'}{' '}
            {train.trainNumber ? <span className="font-mono text-slate-400">#{train.trainNumber}</span> : null}
          </div>
          <div className="flex items-center w-full gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
            <div className="h-[2px] flex-1 bg-white/20 relative flex items-center justify-center">
              <span className="bg-[#101D2B] px-2">
                <Train className="w-4 h-4 text-emerald-400" />
              </span>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              {booking.travelDate}
            </span>
            {booking.departureTime && (
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="w-3.5 h-3.5 text-blue-400" />
                Dep {booking.departureTime}
              </span>
            )}
          </div>
        </div>

        <div className="md:text-right">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
            Destination
          </span>
          <span className="text-xl sm:text-2xl font-black text-white block">{destination}</span>
          {destCode && (
            <span className="font-mono text-xs text-emerald-400">{destCode}</span>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-end gap-2.5">
        <Link
          to={`/my-bookings/${booking._id}`}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition-colors"
        >
          <Ticket className="w-3.5 h-3.5" />
          <span>View Ticket</span>
        </Link>
      </div>
    </section>
  );
};

export default UpcomingJourneyHighlight;
