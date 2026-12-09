import React from 'react';
import { RefreshCw, Radio, AlertCircle } from 'lucide-react';

const TrackingStatus = ({
  lastUpdated,
  onRefresh,
  statusMeta,
  allTrains = [],
  loading,
}) => {
  const formatTime = (date) => {
    if (!date) return 'Unavailable';
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const trackingAvailable = Boolean(statusMeta?.trackingAvailable);
  const isSim = Boolean(statusMeta?.simulationEnabled);
  const gpsCount = statusMeta?.freshGpsCount ?? 0;
  const stationCount = statusMeta?.stationReportedCount ?? 0;
  const delayedCount = allTrains.filter((t) => t.operationalStatus === 'DELAYED').length;
  const cancelledCount = allTrains.filter((t) => t.operationalStatus === 'CANCELLED').length;
  const lastSync = statusMeta?.lastSuccessfulSync || lastUpdated;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 mb-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          {isSim ? (
            <span className="inline-flex items-center gap-1.5 bg-amber-50 text-amber-800 text-xs font-bold px-3 py-1 rounded-full border border-amber-200">
              <AlertCircle className="w-3.5 h-3.5" />
              DEVELOPMENT SIMULATION
            </span>
          ) : trackingAvailable ? (
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-[#059669] text-xs font-bold px-3 py-1 rounded-full border border-emerald-200">
              <Radio className="w-3.5 h-3.5" />
              AUTHORIZED DATA FEED
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-xs font-bold px-3 py-1 rounded-full border border-slate-200">
              <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
              LIVE GPS UNAVAILABLE
            </span>
          )}

          <span className="text-xs text-slate-500">
            {statusMeta?.dataSourceNote ||
              (statusMeta?.configuredProviders?.length > 0
                ? `Providers: ${statusMeta.configuredProviders.join(', ')}`
                : 'No external GPS feed active')}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 ml-auto">
          <span>
            Last Sync: <strong className="text-[#101D2B] font-mono">{formatTime(lastSync)}</strong>
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#101D2B] bg-[#F5F7FA] hover:bg-slate-200 rounded-xl border border-slate-200 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#059669]' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Genuine Backend Metrics */}
      {trackingAvailable ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-slate-100 text-center text-xs">
          <div className="p-2.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
            <div className="text-[#059669] font-bold text-[10px] uppercase">Verified GPS</div>
            <div className="text-lg font-black text-[#101D2B] tabular-nums">{gpsCount}</div>
          </div>
          <div className="p-2.5 bg-blue-50/60 rounded-xl border border-blue-100">
            <div className="text-[#2563EB] font-bold text-[10px] uppercase">Station-Reported</div>
            <div className="text-lg font-black text-[#101D2B] tabular-nums">{stationCount}</div>
          </div>
          <div className="p-2.5 bg-amber-50/60 rounded-xl border border-amber-100">
            <div className="text-amber-700 font-bold text-[10px] uppercase">Delayed</div>
            <div className="text-lg font-black text-amber-800 tabular-nums">{delayedCount}</div>
          </div>
          <div className="p-2.5 bg-red-50/60 rounded-xl border border-red-100">
            <div className="text-red-700 font-bold text-[10px] uppercase">Cancelled</div>
            <div className="text-lg font-black text-red-700 tabular-nums">{cancelledCount}</div>
          </div>
        </div>
      ) : (
        <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
          <span>
            Live GPS tracking is currently unavailable. Station markers and railway route corridors remain visible below.
          </span>
        </div>
      )}
    </div>
  );
};

export default TrackingStatus;
