import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowRightLeft,
  RefreshCw,
  Ticket,
  User,
  Baby,
  AlertCircle,
  SlidersHorizontal,
  Train,
} from 'lucide-react';

const formatLkr = (amount) =>
  `LKR ${Number(amount || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const CLASS_LABELS = {
  FIRST: 'First Class',
  SECOND: 'Second Class',
  THIRD: 'Third Class',
};

const FareResultCard = ({
  result,
  loading = false,
  error = '',
  onRetry,
  onSwapAndRecalculate,
  onRecalculate,
  onChangeJourney,
}) => {
  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-sm animate-pulse space-y-5">
        <div className="h-5 w-48 bg-slate-200 rounded" />
        <div className="h-24 w-full bg-slate-100 rounded-xl" />
        <div className="space-y-3">
          <div className="h-4 w-full bg-slate-100 rounded" />
          <div className="h-4 w-5/6 bg-slate-100 rounded" />
          <div className="h-4 w-2/3 bg-slate-100 rounded" />
        </div>
        <div className="flex gap-2 pt-2">
          <div className="h-9 w-28 bg-slate-200 rounded-xl" />
          <div className="h-9 w-28 bg-slate-200 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-6 sm:p-7 shadow-sm space-y-4">
        <div className="flex items-start gap-3 text-red-700">
          <span className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base font-extrabold text-[#101D2B]">
              Fare Calculation Unavailable
            </h3>
            <p className="text-xs sm:text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#101D2B] hover:bg-[#192D42] text-white text-xs font-bold transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
          {onChangeJourney && (
            <button
              type="button"
              onClick={onChangeJourney}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5F7FA] hover:bg-slate-200 text-[#101D2B] border border-slate-200 text-xs font-semibold transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Change Journey</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-center shadow-sm space-y-2.5">
        <div className="w-12 h-12 rounded-2xl bg-[#F5F7FA] border border-slate-200 flex items-center justify-center mx-auto">
          <Ticket className="w-6 h-6 text-[#059669]" />
        </div>
        <h3 className="text-base font-extrabold text-[#101D2B]">
          Ready to Estimate Your Fare
        </h3>
        <p className="text-xs sm:text-sm text-[#64748B] max-w-sm mx-auto">
          Select your stations, passenger details, and travel class, then click Calculate Fare.
        </p>
      </div>
    );
  }

  const PassengerIcon = result.passengerType === 'CHILD' ? Baby : User;
  const classLabel = CLASS_LABELS[result.trainClass] || result.trainClass;
  const passengerLabel = result.passengerType === 'CHILD' ? 'Child' : 'Adult';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_14px_40px_-14px_rgba(16,29,43,0.12)] overflow-hidden">
      {/* Dark Navy Summary Header */}
      <div className="bg-[#101D2B] text-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Your Estimated Journey Fare
          </span>
          <span className="text-[11px] font-semibold bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-full">
            {result.currency || 'LKR'} Estimate
          </span>
        </div>

        {/* Prominent Total Fare */}
        <div>
          <span className="text-xs text-slate-300 block">Total Estimated Fare</span>
          <div className="text-3xl sm:text-4xl font-black tracking-tight text-white mt-0.5 tabular-nums">
            {formatLkr(result.totalFare)}
          </div>
        </div>

        {/* Journey Direction */}
        <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-white">
          <span>{result.origin}</span>
          <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{result.destination}</span>
        </div>
      </div>

      {/* Passenger Details & Fare Breakdown */}
      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F7FA] border border-slate-200/80 font-semibold text-[#101D2B]">
            <PassengerIcon className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{passengerLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F7FA] border border-slate-200/80 font-semibold text-[#101D2B]">
            <span>
              {result.passengers} {result.passengers === 1 ? 'Passenger' : 'Passengers'}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/80 font-bold text-[#059669]">
            <Train className="w-3.5 h-3.5" />
            <span>{classLabel}</span>
          </span>
        </div>

        {/* Fare Breakdown Table */}
        <div className="rounded-xl border border-slate-200/80 overflow-hidden">
          <table className="w-full text-xs sm:text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr className="bg-white">
                <td className="px-4 py-3 text-[#64748B]">Fare per passenger</td>
                <td className="px-4 py-3 text-right font-bold text-[#101D2B] tabular-nums">
                  {formatLkr(result.farePerPassenger)}
                </td>
              </tr>
              <tr className="bg-white">
                <td className="px-4 py-3 text-[#64748B]">Number of passengers</td>
                <td className="px-4 py-3 text-right font-bold text-[#101D2B] tabular-nums">
                  {result.passengers}
                </td>
              </tr>
              <tr className="bg-[#F5F7FA]">
                <td className="px-4 py-3 font-bold text-[#101D2B]">Total fare</td>
                <td className="px-4 py-3 text-right font-black text-[#059669] tabular-nums">
                  {formatLkr(result.totalFare)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Transparent Calculation Formula */}
        <div className="px-3.5 py-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-[#101D2B] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[#64748B] font-medium">Calculation:</span>
          <span className="font-mono font-bold text-[#101D2B]">
            {formatLkr(result.farePerPassenger)} × {result.passengers} = {formatLkr(result.totalFare)}
          </span>
        </div>

        {/* Summary Actions */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onSwapAndRecalculate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F7FA] hover:bg-slate-200 text-[#101D2B] border border-slate-200 text-xs font-semibold transition-colors"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Swap Stations</span>
          </button>

          <button
            type="button"
            onClick={onRecalculate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F7FA] hover:bg-slate-200 text-[#101D2B] border border-slate-200 text-xs font-semibold transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#059669]" />
            <span>Calculate Again</span>
          </button>

          <button
            type="button"
            onClick={onChangeJourney}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-semibold transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Change Journey</span>
          </button>

          <Link
            to={`/routes?from=${encodeURIComponent(result.origin)}&to=${encodeURIComponent(result.destination)}`}
            className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold transition-colors"
          >
            <Train className="w-3.5 h-3.5" />
            <span>View Train Schedules</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default FareResultCard;
