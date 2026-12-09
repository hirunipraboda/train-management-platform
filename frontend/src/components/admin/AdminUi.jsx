import React from 'react';
import { X, AlertTriangle, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';

export const StatusBadge = ({ value, map = {} }) => {
  const key = String(value || '').toUpperCase();
  const defaults = {
    ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PAID: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ON_TIME: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    PENDING_PAYMENT: 'bg-amber-50 text-amber-700 border-amber-200',
    DELAYED: 'bg-amber-50 text-amber-700 border-amber-200',
    IN_PROGRESS: 'bg-blue-50 text-blue-700 border-blue-200',
    UNDER_REVIEW: 'bg-amber-50 text-amber-700 border-amber-200',
    MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
    LOW: 'bg-slate-100 text-slate-700 border-slate-200',
    HIGH: 'bg-red-50 text-red-700 border-red-200',
    CANCELLED: 'bg-red-50 text-red-700 border-red-200',
    SUSPENDED: 'bg-red-50 text-red-700 border-red-200',
    INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
    FAILED: 'bg-red-50 text-red-700 border-red-200',
    REFUNDED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    DISRUPTED: 'bg-red-50 text-red-700 border-red-200',
  };
  const cls = map[key] || defaults[key] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = String(value || '—').replace(/_/g, ' ');
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${cls}`}>
      {label}
    </span>
  );
};

export const ToastBanner = ({ toast, onClose }) => {
  if (!toast?.message) return null;
  const isError = toast.type === 'error';
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[100] max-w-md flex items-center gap-3 px-4 py-3 rounded-xl border shadow-xl text-sm font-medium transition-all ${
        isError
          ? 'bg-red-50 border-red-200 text-red-800'
          : 'bg-[#101D2B] border-slate-700 text-white'
      }`}
    >
      {isError ? (
        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
      )}
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss notification"
        className="p-1 rounded-lg opacity-75 hover:opacity-100"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export const AdminModal = ({ open, onClose, title, subtitle, children, maxWidth = 'max-w-xl' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#101D2B]/60 backdrop-blur-xs">
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-[#101D2B]">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;
  const confirmCls =
    tone === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : 'bg-[#059669] hover:bg-[#047857] text-white';

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-[#101D2B]/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              tone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-[#059669]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base font-bold text-[#101D2B]">{title}</h3>
            <p className="text-sm text-slate-600 mt-1">{message}</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 ${confirmCls}`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export const PaginationBar = ({ meta, onPageChange }) => {
  const page = meta?.page || 1;
  const totalPages = meta?.totalPages || 1;
  const total = meta?.total ?? 0;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/60 text-xs text-slate-600">
      <span>
        Showing page <strong className="text-[#101D2B]">{page}</strong> of{' '}
        <strong className="text-[#101D2B]">{totalPages}</strong> ({total} total record{total === 1 ? '' : 's'})
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed font-medium text-slate-700"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          Prev
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed font-medium text-slate-700"
        >
          Next
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const TableSkeleton = ({ rows = 5, cols = 6 }) => (
  <div className="p-4 space-y-3">
    {Array.from({ length: rows }).map((_, r) => (
      <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((__, c) => (
          <div key={c} className="h-5 bg-slate-100 rounded-md animate-pulse" />
        ))}
      </div>
    ))}
  </div>
);

export const EmptyState = ({ title = 'No records found', description = 'Try adjusting your search or filters.' }) => (
  <div className="py-12 px-4 text-center">
    <p className="text-sm font-semibold text-[#101D2B]">{title}</p>
    <p className="text-xs text-slate-500 mt-1">{description}</p>
  </div>
);

export const HorizontalBarChart = ({ data = [], labelKey, valueKey, color = '#059669', emptyText = 'No data available yet' }) => {
  if (!data || data.length === 0) {
    return <p className="text-xs text-slate-400 py-8 text-center">{emptyText}</p>;
  }
  const maxVal = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1);
  return (
    <div className="space-y-2.5">
      {data.map((item, idx) => {
        const val = Number(item[valueKey]) || 0;
        const pct = Math.max(4, Math.round((val / maxVal) * 100));
        return (
          <div key={idx} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 truncate pr-2">
                {String(item[labelKey] || '—').replace(/_/g, ' ')}
              </span>
              <span className="font-bold text-[#101D2B] tabular-nums shrink-0">{val.toLocaleString()}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const VerticalBarChart = ({ data = [], labelKey, valueKey, color = '#2563EB', emptyText = 'No time-series data yet' }) => {
  if (!data || data.length === 0) {
    return <p className="text-xs text-slate-400 py-10 text-center">{emptyText}</p>;
  }
  const slice = data.slice(-12);
  const maxVal = Math.max(...slice.map((d) => Number(d[valueKey]) || 0), 1);

  return (
    <div className="h-44 flex items-end gap-2 pt-4">
      {slice.map((item, idx) => {
        const val = Number(item[valueKey]) || 0;
        const heightPct = Math.max(6, Math.round((val / maxVal) * 100));
        const rawLabel = String(item[labelKey] || '');
        const shortLabel = rawLabel.length >= 10 ? rawLabel.slice(5) : rawLabel;
        return (
          <div key={idx} className="flex-1 min-w-0 flex flex-col items-center gap-1.5 h-full justify-end">
            <span className="text-[10px] font-semibold text-slate-600 tabular-nums">{val}</span>
            <div className="w-full flex-1 flex items-end">
              <div
                title={`${rawLabel}: ${val}`}
                className="w-full rounded-t-md transition-all duration-500"
                style={{ height: `${heightPct}%`, backgroundColor: color }}
              />
            </div>
            <span className="text-[10px] text-slate-400 truncate max-w-full">{shortLabel}</span>
          </div>
        );
      })}
    </div>
  );
};
