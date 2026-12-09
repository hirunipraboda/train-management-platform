import React from 'react';
import { X, Train, MapPin, Calendar, Clock, Loader2, CheckCircle2 } from 'lucide-react';
import { getCategoryMeta, getSeverityMeta, getStatusMeta } from './issueConstants';

const LIFECYCLE_STAGES = [
  { key: 'SUBMITTED', label: 'Report Submitted', desc: 'Logged with unique tracking ID' },
  { key: 'UNDER_REVIEW', label: 'Under Review', desc: 'Railway administration is reviewing the report' },
  { key: 'IN_PROGRESS', label: 'In Progress', desc: 'Assigned for investigation or remediation' },
  { key: 'RESOLVED', label: 'Resolved', desc: 'Issue marked resolved by administration' },
];

const getStageIndex = (status) => {
  if (status === 'RESOLVED') return 3;
  if (status === 'IN_PROGRESS') return 2;
  return 1; // UNDER_REVIEW
};

const IssueReportModal = ({ issue, loading, error, onClose }) => {
  if (!issue && !loading && !error) return null;

  const catMeta = issue ? getCategoryMeta(issue.issueType) : null;
  const sevMeta = issue ? getSeverityMeta(issue.severity) : null;
  const statusMeta = issue ? getStatusMeta(issue.status) : null;
  const StatusIcon = statusMeta?.icon;
  const currentStageIdx = issue ? getStageIndex(issue.status) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#101D2B]/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Incident Report Details
            </span>
            <h3 className="text-lg font-extrabold text-[#101D2B] font-mono">
              {issue?.reportId || 'Loading...'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report details"
            className="w-9 h-9 rounded-xl bg-[#F5F7FA] hover:bg-slate-200 text-[#101D2B] flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {loading && (
            <div className="py-12 text-center space-y-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] mx-auto" />
              <p className="text-xs font-semibold text-slate-500">Loading report details...</p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {issue && !loading && (
            <>
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-3 py-1 rounded-lg bg-[#F5F7FA] border border-slate-200 font-bold text-[#101D2B]">
                  {catMeta.label}
                </span>
                <span className={`px-3 py-1 rounded-lg border font-bold ${sevMeta.badgeClass}`}>
                  {sevMeta.label} Severity
                </span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border font-bold ${statusMeta.badgeClass}`}>
                  <StatusIcon className="w-3.5 h-3.5" />
                  <span>{statusMeta.label}</span>
                </span>
              </div>

              {/* Description */}
              <div className="rounded-xl bg-[#F5F7FA] border border-slate-200/80 p-4 space-y-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Issue Description
                </span>
                <p className="text-sm text-[#101D2B] leading-relaxed whitespace-pre-wrap">
                  {issue.description}
                </p>
              </div>

              {/* Train & Station / Journey Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {issue.trainId && (
                  <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-start gap-2.5">
                    <Train className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Train Service
                      </span>
                      <span className="font-bold text-[#101D2B]">
                        {issue.trainId.trainName} (#{issue.trainId.trainNumber})
                      </span>
                    </div>
                  </div>
                )}

                {(issue.stationId || issue.stationLocation) && (
                  <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Station / Location
                      </span>
                      <span className="font-bold text-[#101D2B]">
                        {issue.stationId
                          ? `${issue.stationId.name} (${issue.stationId.code})`
                          : issue.stationLocation}
                      </span>
                    </div>
                  </div>
                )}

                {issue.journeyRoute && (
                  <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Journey Route
                      </span>
                      <span className="font-bold text-[#101D2B]">{issue.journeyRoute}</span>
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-xl border border-slate-200/80 bg-white flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Submission Date
                    </span>
                    <span className="font-bold text-[#101D2B]">
                      {issue.createdAt ? new Date(issue.createdAt).toLocaleString() : 'Recorded'}
                    </span>
                    {(issue.incidentDate || issue.incidentTime) && (
                      <span className="text-[11px] text-slate-500 block mt-0.5">
                        Incident: {issue.incidentDate} {issue.incidentTime}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Verified Lifecycle Progress */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#101D2B]">
                    Report Progress
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Current Status: <strong>{statusMeta.label}</strong>
                  </span>
                </div>

                <div className="space-y-2.5">
                  {LIFECYCLE_STAGES.map((stage, idx) => {
                    const isCurrent = idx === currentStageIdx;
                    const isPassed = idx < currentStageIdx;
                    return (
                      <div
                        key={stage.key}
                        className={`flex items-start gap-3 p-3 rounded-xl border ${
                          isCurrent
                            ? 'bg-blue-50/60 border-[#2563EB]/40'
                            : isPassed
                            ? 'bg-emerald-50/40 border-emerald-200/70'
                            : 'bg-slate-50/60 border-slate-200/70 opacity-65'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                            isCurrent
                              ? 'bg-[#2563EB] text-white'
                              : isPassed
                              ? 'bg-[#059669] text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {isPassed ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#101D2B]">{stage.label}</span>
                            {isCurrent && (
                              <span className="text-[10px] font-bold text-[#2563EB] bg-white px-2 py-0.5 rounded-full border border-blue-200">
                                Current Stage
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">{stage.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default IssueReportModal;
