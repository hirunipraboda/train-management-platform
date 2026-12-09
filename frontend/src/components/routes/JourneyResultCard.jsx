import React from 'react';
import { Link } from 'react-router-dom';
import {
  Train,
  Clock,
  ArrowRight,
  Ticket,
  Calendar,
  MapPin,
  Route as RouteIcon,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const STATUS_STYLES = {
  Scheduled: {
    badge: 'bg-blue-50/80 text-slate-700 border-blue-200/80',
    dot: 'bg-[#2563EB]',
  },
  Running: {
    badge: 'bg-emerald-50 text-[#059669] border-emerald-200',
    dot: 'bg-[#059669]',
  },
  Delayed: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  Cancelled: {
    badge: 'bg-red-50 text-red-700 border-red-200',
    dot: 'bg-red-500',
  },
  Unknown: {
    badge: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
  },
};

const SERVICE_TYPE_STYLES = {
  Express: 'bg-blue-50 text-[#2563EB] border-blue-200/80',
  Intercity: 'bg-emerald-50 text-[#059669] border-emerald-200/80',
  Normal: 'bg-slate-100 text-slate-700 border-slate-200',
  Slow: 'bg-slate-100 text-slate-700 border-slate-200',
};

const JourneyResultCard = ({
  journey,
  fromFallback,
  toFallback,
  isExpanded,
  onToggleStops,
}) => {
  const stops = journey.intermediateStops || [];
  const intermediateCount = Math.max(0, stops.length - 2);
  const serviceLabel = journey.trainType === 'Normal' ? 'Slow' : journey.trainType || 'Service';
  const serviceStyle = SERVICE_TYPE_STYLES[journey.trainType] || SERVICE_TYPE_STYLES.Normal;

  const rawState = journey.operationalStatus?.state || 'Scheduled';
  const isVerified = Boolean(journey.operationalStatus?.verified);
  const displayState = (rawState === 'Running' || rawState === 'Delayed') && !isVerified ? 'Scheduled' : rawState;
  const statusStyle = STATUS_STYLES[displayState] || STATUS_STYLES.Unknown;
  const isCancelled = displayState === 'Cancelled';

  const originName = journey.originStation?.name || fromFallback;
  const originCode = journey.originStation?.code || '';
  const destName = journey.destinationStation?.name || toFallback;
  const destCode = journey.destinationStation?.code || '';

  return (
    <article className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_6px_24px_-10px_rgba(16,29,43,0.08)] hover:border-slate-300 hover:shadow-[0_12px_32px_-12px_rgba(16,29,43,0.12)] transition-all duration-200 overflow-hidden">
      <div className="p-5 sm:p-6 space-y-5">
        {/* A. Train Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#101D2B] text-white flex items-center justify-center shrink-0 shadow-sm">
              <Train className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-base sm:text-lg text-[#101D2B] tracking-tight truncate">
                  {journey.trainName}
                </h3>
                <span className="font-mono text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200/80 px-2 py-0.5 rounded-md">
                  #{journey.trainNumber}
                </span>
                <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${serviceStyle}`}>
                  {serviceLabel}
                </span>
                {journey.isOvernight && (
                  <span className="text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                    Overnight (+1d)
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center sm:justify-end shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full border ${statusStyle.badge}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
              <span>{displayState}</span>
              {displayState === 'Delayed' && journey.operationalStatus?.delayMinutes > 0 && (
                <span>(+{journey.operationalStatus.delayMinutes}m)</span>
              )}
            </span>
          </div>
        </div>

        {/* B. Journey Timeline (Horizontal on Desktop, Vertical/Stacked on Mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_1.5fr_1fr] gap-5 items-center py-1">
          {/* Departure */}
          <div className="flex md:block items-baseline justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Scheduled Departure
              </span>
              <span className="text-2xl sm:text-3xl font-black text-[#101D2B] tracking-tight tabular-nums">
                {journey.departureTime}
              </span>
            </div>
            <div className="text-right md:text-left md:mt-1">
              <span className="text-sm font-bold text-[#101D2B] block">{originName}</span>
              {originCode && (
                <span className="font-mono text-[11px] font-semibold text-[#2563EB] bg-blue-50 px-1.5 py-0.5 rounded">
                  {originCode}
                </span>
              )}
            </div>
          </div>

          {/* Center Railway Connector */}
          <div className="flex md:flex-col items-center justify-between md:justify-center gap-3 px-2 py-3 md:py-0 border-y md:border-y-0 border-slate-100">
            <div className="flex items-center gap-2 text-xs font-bold text-[#101D2B]">
              <Clock className="w-3.5 h-3.5 text-[#059669]" />
              <span>{journey.duration || '—'}</span>
            </div>

            {/* Horizontal Railway Line (Desktop) */}
            <div className="hidden md:flex items-center w-full gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] ring-4 ring-blue-50 shrink-0" />
              <div className="h-[2px] flex-1 bg-gradient-to-r from-[#2563EB]/40 via-slate-300 to-[#059669]/40 relative flex items-center justify-center">
                <span className="bg-white px-2 py-0.5 rounded-full border border-slate-200 shadow-xs">
                  <Train className="w-3.5 h-3.5 text-[#101D2B]" />
                </span>
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-[#059669] ring-4 ring-emerald-50 shrink-0" />
            </div>

            <div className="text-[11px] font-medium text-slate-500">
              {journey.distance || 0} km · {stops.length} stops
              {intermediateCount > 0 ? ` (${intermediateCount} intermediate)` : ''}
            </div>
          </div>

          {/* Arrival */}
          <div className="flex md:block items-baseline justify-between gap-2 md:text-right">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Scheduled Arrival
              </span>
              <span className="text-2xl sm:text-3xl font-black text-[#101D2B] tracking-tight tabular-nums">
                {journey.arrivalTime}
              </span>
            </div>
            <div className="text-right md:mt-1">
              <span className="text-sm font-bold text-[#101D2B] block">{destName}</span>
              {destCode && (
                <span className="font-mono text-[11px] font-semibold text-[#059669] bg-emerald-50 px-1.5 py-0.5 rounded">
                  {destCode}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* C. Compact Train Information Row */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-3.5 py-2.5 rounded-xl bg-[#F5F7FA] border border-slate-200/70 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Operating: <strong className="text-[#101D2B]">{(journey.operatingDays || ['DAILY']).join(', ')}</strong></span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Train className="w-3.5 h-3.5 text-[#059669]" />
            <span>Type: <strong className="text-[#101D2B]">{serviceLabel}</strong></span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>Duration: <strong className="text-[#101D2B]">{journey.duration || '—'}</strong></span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RouteIcon className="w-3.5 h-3.5 text-slate-500" />
            <span>Distance: <strong className="text-[#101D2B]">{journey.distance || 0} km</strong></span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-500" />
            <span>Stops: <strong className="text-[#101D2B]">{stops.length}</strong></span>
          </span>
        </div>

        {/* 6. Expandable Vertical Intermediate Stops Timeline */}
        {isExpanded && stops.length > 0 && (
          <div className="rounded-xl bg-[#F5F7FA] border border-slate-200/80 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#101D2B]">
                Journey Stops Timeline ({stops.length} Stations)
              </span>
              <span className="text-[11px] text-slate-500">Timetable sequence</span>
            </div>

            <div className="relative pl-6 space-y-3 before:content-[''] before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {stops.map((st, idx) => {
                const isOrigin = idx === 0;
                const isDest = idx === stops.length - 1;
                const dotClass = isOrigin
                  ? 'bg-[#2563EB] ring-4 ring-blue-100'
                  : isDest
                  ? 'bg-[#059669] ring-4 ring-emerald-100'
                  : 'bg-white border-2 border-slate-400';

                return (
                  <div
                    key={`${st.stopOrder}-${st.stationCode || st.stationName}`}
                    className={`relative flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-3.5 py-2.5 rounded-xl border ${
                      isOrigin
                        ? 'bg-blue-50/50 border-blue-200/80'
                        : isDest
                        ? 'bg-emerald-50/50 border-emerald-200/80'
                        : 'bg-white border-slate-200/80'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-full absolute -left-[20px] top-4 sm:top-1/2 sm:-translate-y-1/2 ${dotClass}`}
                    />

                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] font-bold text-slate-400">
                        #{st.stopOrder}
                      </span>
                      <span className="font-bold text-xs sm:text-sm text-[#101D2B] truncate">
                        {st.stationName}
                      </span>
                      {st.stationCode && (
                        <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {st.stationCode}
                        </span>
                      )}
                      {isOrigin && (
                        <span className="text-[10px] font-bold text-[#2563EB] bg-blue-100/80 px-2 py-0.5 rounded-full">
                          Origin
                        </span>
                      )}
                      {isDest && (
                        <span className="text-[10px] font-bold text-[#059669] bg-emerald-100/80 px-2 py-0.5 rounded-full">
                          Destination
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 text-xs font-mono text-slate-600 shrink-0">
                      {st.arrivalTime && (
                        <span>
                          Arr: <strong className="text-[#101D2B]">{st.arrivalTime}</strong>
                        </span>
                      )}
                      {st.departureTime && (
                        <span>
                          Dep: <strong className="text-[#101D2B]">{st.departureTime}</strong>
                        </span>
                      )}
                      {!st.arrivalTime && !st.departureTime && <span>—</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* D. Card Actions */}
        <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
          {stops.length > 0 && (
            <button
              type="button"
              onClick={onToggleStops}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold text-[#101D2B] bg-slate-100 hover:bg-slate-200 border border-slate-200/80 transition-colors"
            >
              <span>{isExpanded ? 'Hide Stops' : `Intermediate Stops (${stops.length})`}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          {journey.routeId && (
            <Link
              to={`/routes/${journey.routeId}`}
              className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold text-[#101D2B] bg-white hover:bg-slate-50 border border-slate-200 transition-colors"
            >
              <span>Stations</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
            </Link>
          )}

          {isCancelled ? (
            <span className="h-9 inline-flex items-center gap-1.5 px-4 rounded-xl text-xs font-bold text-red-700 bg-red-50 border border-red-200">
              Service Cancelled
            </span>
          ) : (
            journey.scheduleId && (
              <Link
                to={`/booking/${journey.scheduleId}?origin=${encodeURIComponent(originName)}&destination=${encodeURIComponent(destName)}`}
                className="h-9 inline-flex items-center gap-1.5 px-4 rounded-xl text-xs font-bold text-white bg-[#059669] hover:bg-[#047857] shadow-sm transition-colors"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>Book Train</span>
              </Link>
            )
          )}
        </div>
      </div>
    </article>
  );
};

export default JourneyResultCard;
