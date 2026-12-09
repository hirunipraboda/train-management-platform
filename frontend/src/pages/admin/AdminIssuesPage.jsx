import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import {
  StatusBadge,
  AdminModal,
  PaginationBar,
  TableSkeleton,
  EmptyState,
  ToastBanner,
} from '../../components/admin/AdminUi';
import { Search, Eye } from 'lucide-react';

const STATUSES = ['UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED'];
const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH'];

const AdminIssuesPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [page, setPage] = useState(1);

  const [activeIssue, setActiveIssue] = useState(null);
  const [nextStatus, setNextStatus] = useState('UNDER_REVIEW');
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchIssues = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getIssues({
        page,
        limit: 15,
        search,
        status: statusFilter,
        severity: severityFilter,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load issue reports.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, severityFilter]);

  useEffect(() => {
    fetchIssues();
  }, [fetchIssues]);

  const openIssueModal = (issue) => {
    setActiveIssue(issue);
    setNextStatus(issue.status || 'UNDER_REVIEW');
    setAdminNote('');
  };

  const handleUpdateIssue = async (e) => {
    e.preventDefault();
    if (!activeIssue) return;
    setSaving(true);
    try {
      const updated = await adminService.updateIssueStatus(activeIssue._id, {
        status: nextStatus,
        adminNote,
      });
      setActiveIssue(updated);
      setAdminNote('');
      showToast(`Updated issue ${updated.reportId} to ${updated.status.replace(/_/g, ' ')}.`);
      fetchIssues();
    } catch (err) {
      showToast(err.message || 'Failed to update issue.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101D2B]">Issue Reports</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage passenger-reported service incidents through the UNDER REVIEW → IN PROGRESS → RESOLVED lifecycle.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by tracking ID (TT-XXXX) or description..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
        <select
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <EmptyState title="No issue reports found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Tracking ID</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Context</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reported</th>
                  <th className="px-4 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((issue) => (
                  <tr key={issue._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#101D2B] whitespace-nowrap">
                      {issue.reportId}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {String(issue.issueType || '').replace(/_/g, ' ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-xs">
                      <div className="truncate font-medium text-slate-800">{issue.description}</div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {issue.trainId?.trainName || issue.journeyRoute || issue.stationId?.name || issue.stationLocation || 'General'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={issue.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={issue.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(issue.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openIssueModal(issue)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar meta={meta} onPageChange={setPage} />
      </div>

      <AdminModal
        open={Boolean(activeIssue)}
        onClose={() => setActiveIssue(null)}
        title={activeIssue ? `Issue ${activeIssue.reportId}` : ''}
        subtitle={activeIssue ? String(activeIssue.issueType || '').replace(/_/g, ' ') : ''}
        maxWidth="max-w-2xl"
      >
        {activeIssue && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap gap-2">
              <StatusBadge value={activeIssue.severity} />
              <StatusBadge value={activeIssue.status} />
              <span className="text-slate-500">
                Submitted {new Date(activeIssue.createdAt).toLocaleString()}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed">
              {activeIssue.description}
            </div>

            <form onSubmit={handleUpdateIssue} className="space-y-3 border-t border-slate-100 pt-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Update Lifecycle Status</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Administrative Note (optional)
                </label>
                <textarea
                  rows={3}
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="Record investigation or remediation notes..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold disabled:opacity-60"
                >
                  {saving ? 'Updating...' : 'Save Status Update'}
                </button>
              </div>
            </form>

            {(activeIssue.adminNotes || []).length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <h4 className="font-bold text-[#101D2B]">Administrative Notes History</h4>
                {activeIssue.adminNotes.map((n, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-slate-800">{n.note}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      By {n.author} · {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </AdminModal>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminIssuesPage;
