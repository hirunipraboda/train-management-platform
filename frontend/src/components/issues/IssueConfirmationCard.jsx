import React, { useState } from 'react';
import { CheckCircle2, Copy, Check, Eye } from 'lucide-react';
import { getCategoryMeta, getSeverityMeta, getStatusMeta } from './issueConstants';

const IssueConfirmationCard = ({ report, onViewDetails, onDismiss }) => {
  const [copied, setCopied] = useState(false);
  if (!report) return null;

  const catMeta = getCategoryMeta(report.issueType);
  const sevMeta = getSeverityMeta(report.severity);
  const statusMeta = getStatusMeta(report.status);
  const StatusIcon = statusMeta.icon;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report.reportId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200 p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0 shadow-sm">
            <CheckCircle2 className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#101D2B]">
              Your Report Has Been Submitted!
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Keep your tracking ID to follow the progress of your report.
            </p>
          </div>
        </div>

        {/* Tracking ID Pill + Copy */}
        <div className="flex items-center gap-2 bg-white border border-emerald-200 rounded-xl px-3.5 py-2 self-start">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Tracking ID
            </span>
            <span className="font-mono text-base font-black text-[#101D2B]">
              {report.reportId}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="p-2 rounded-lg bg-[#F5F7FA] hover:bg-slate-200 text-[#101D2B] transition-colors"
            title="Copy tracking ID"
            aria-label="Copy tracking ID"
          >
            {copied ? <Check className="w-4 h-4 text-[#059669]" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-emerald-200/70">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-[#101D2B]">
            {catMeta.label}
          </span>
          <span className={`px-2.5 py-1 rounded-lg border font-bold ${sevMeta.badgeClass}`}>
            {sevMeta.label} Severity
          </span>
          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border font-bold ${statusMeta.badgeClass}`}>
            <StatusIcon className="w-3.5 h-3.5" />
            <span>{statusMeta.label}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onViewDetails(report.reportId || report._id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#101D2B] hover:bg-[#192D42] text-white text-xs font-bold transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>View Details</span>
          </button>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default IssueConfirmationCard;
