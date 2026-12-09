import React, { useState, useMemo } from 'react';
import {
  FileText,
  SearchCheck,
  Loader2,
  CheckCircle2,
  Search,
  Train,
  Calendar,
  Eye,
  AlertCircle,
  RefreshCw,
  ArrowUpDown,
  PlusCircle,
} from 'lucide-react';
import { getCategoryMeta, getSeverityMeta, getStatusMeta } from './issueConstants';

const SEVERITY_WEIGHT = { HIGH: 3, MEDIUM: 2, LOW: 1 };

const STATUS_TABS = [
  { value: 'ALL', label: 'All Reports' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'RESOLVED', label: 'Resolved' },
];

const MyReportedIssuesSection = ({
  issues = [],
  loading = false,
  error = '',
  onRetry,
  onViewDetails,
  onScrollToForm,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('recent');

  // Real statistics computed from actual MongoDB reports
  const stats = useMemo(() => {
    const total = issues.length;
    const underReview = issues.filter((i) => i.status === 'UNDER_REVIEW').length;
    const inProgress = issues.filter((i) => i.status === 'IN_PROGRESS').length;
    const resolved = issues.filter((i) => i.status === 'RESOLVED').length;
    return { total, underReview, inProgress, resolved };
  }, [issues]);

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = issues.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
      if (q) {
        const matchesId = item.reportId?.toLowerCase().includes(q);
        const matchesTrainName = item.trainId?.trainName?.toLowerCase().includes(q);
        const matchesTrainNum = String(item.trainId?.trainNumber || '').toLowerCase().includes(q);
        const matchesDesc = item.description?.toLowerCase().includes(q);
        if (!matchesId && !matchesTrainName && !matchesTrainNum && !matchesDesc) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === 'severity') {
        return (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0);
      }
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [issues, searchQuery, statusFilter, severityFilter, sortBy]);

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#101D2B] tracking-tight">
          My Reported Issues
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          View and follow the progress of the issues you have reported.
        </p>
      </div>

      {/* 7. Report Statistics Dashboard */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#101D2B] text-white flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </span>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Total Reports
            </span>
            <span className="text-xl font-black text-[#101D2B] tabular-nums">{stats.total}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] border border-blue-200/80 flex items-center justify-center shrink-0">
            <SearchCheck className="w-4 h-4" />
          </span>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Under Review
            </span>
            <span className="text-xl font-black text-[#101D2B] tabular-nums">{stats.underReview}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center justify-center shrink-0">
            <Loader2 className="w-4 h-4" />
          </span>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              In Progress
            </span>
            <span className="text-xl font-black text-[#101D2B] tabular-nums">{stats.inProgress}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex items-center gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-emerald-50 text-[#059669] border border-emerald-200/80 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </span>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Resolved
            </span>
            <span className="text-xl font-black text-[#101D2B] tabular-nums">{stats.resolved}</span>
          </div>
        </div>
      </div>

      {/* 6. Search & Filtering Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by report ID (TT-XXXX), train name/number, or description..."
              aria-label="Search reported issues"
              className="w-full h-10 pl-9 pr-3 bg-[#F5F7FA] border border-slate-200 rounded-xl text-xs sm:text-sm text-[#101D2B] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="w-full h-10 px-3 bg-[#F5F7FA] border border-slate-200 rounded-xl text-xs font-semibold text-[#101D2B] focus:bg-white focus:outline-none focus:border-[#2563EB] cursor-pointer"
            >
              <option value="ALL">All Severities</option>
              <option value="LOW">Low Severity</option>
              <option value="MEDIUM">Medium Severity</option>
              <option value="HIGH">High Severity</option>
            </select>
          </div>

          <div className="md:col-span-3 relative">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Sort reports"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full h-10 pl-8 pr-3 bg-[#F5F7FA] border border-slate-200 rounded-xl text-xs font-semibold text-[#101D2B] focus:bg-white focus:outline-none focus:border-[#2563EB] cursor-pointer"
            >
              <option value="recent">Sort: Most Recent</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="severity">Sort: Highest Severity</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                  active
                    ? 'bg-[#101D2B] text-white border-[#101D2B] shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* API Error State */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-red-200 text-xs font-bold text-red-700 hover:bg-red-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm animate-pulse space-y-4"
            >
              <div className="flex justify-between">
                <div className="h-5 w-24 bg-slate-200 rounded" />
                <div className="h-5 w-24 bg-slate-100 rounded-full" />
              </div>
              <div className="h-4 w-48 bg-slate-200 rounded" />
              <div className="h-3 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredIssues.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#F5F7FA] border border-slate-200 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6 text-slate-400" />
          </div>
          <h3 className="text-base font-extrabold text-[#101D2B]">
            No reports submitted yet.
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            {issues.length > 0
              ? 'No reports match your active search or filter criteria. Try clearing your filters.'
              : 'Any issues you report will appear here so you can follow their progress.'}
          </p>
          {issues.length === 0 && onScrollToForm && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onScrollToForm}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#101D2B] text-white text-xs font-bold hover:bg-[#192D42] transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Submit a Report</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Report Cards */}
      {!loading && !error && filteredIssues.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredIssues.map((issue) => {
            const catMeta = getCategoryMeta(issue.issueType);
            const sevMeta = getSeverityMeta(issue.severity);
            const statusMeta = getStatusMeta(issue.status);
            const CatIcon = catMeta.icon;
            const StatusIcon = statusMeta.icon;
            const createdDate = issue.createdAt
              ? new Date(issue.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';

            return (
              <article
                key={issue._id || issue.reportId}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:border-slate-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-black text-[#101D2B] bg-[#F5F7FA] border border-slate-200 px-2.5 py-1 rounded-lg">
                      {issue.reportId}
                    </span>

                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${sevMeta.badgeClass}`}>
                        {sevMeta.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${statusMeta.badgeClass}`}
                      >
                        <StatusIcon className="w-3 h-3" />
                        <span>{statusMeta.label}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-[#F5F7FA] border border-slate-200 text-[#101D2B] flex items-center justify-center shrink-0">
                      <CatIcon className="w-4 h-4 text-[#059669]" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#101D2B] truncate">{catMeta.label}</h3>
                      {issue.trainId && (
                        <span className="text-xs text-slate-500 inline-flex items-center gap-1 truncate">
                          <Train className="w-3 h-3 text-[#2563EB]" />
                          {issue.trainId.trainName} (#{issue.trainId.trainNumber})
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                    {issue.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{createdDate || 'Submitted'}</span>
                  </span>

                  <button
                    type="button"
                    onClick={() => onViewDetails(issue.reportId || issue._id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F5F7FA] hover:bg-[#101D2B] text-[#101D2B] hover:text-white font-semibold border border-slate-200 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Details</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default MyReportedIssuesSection;
