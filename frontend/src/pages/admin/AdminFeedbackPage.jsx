import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import {
  PaginationBar,
  TableSkeleton,
  EmptyState,
  ToastBanner,
} from '../../components/admin/AdminUi';
import { Search, Star } from 'lucide-react';

const AdminFeedbackPage = () => {
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [meta, setMeta] = useState({});
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [trainFilter, setTrainFilter] = useState('');
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    adminService
      .getTrains({ limit: 100 })
      .then((res) => setTrains(res.items || []))
      .catch(() => {});
  }, []);

  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getFeedback({
        page,
        limit: 15,
        search,
        rating: ratingFilter,
        trainId: trainFilter,
      });
      setItems(res.items);
      setSummary(res.summary || {});
      setMeta(res.meta);
    } catch (err) {
      setToast({ message: err.message || 'Failed to load feedback.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [page, search, ratingFilter, trainFilter]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  const metricCards = [
    { label: 'Overall Rating', val: summary.avgRating },
    { label: 'Punctuality', val: summary.avgPunctuality },
    { label: 'Cleanliness', val: summary.avgCleanliness },
    { label: 'Comfort', val: summary.avgComfort },
    { label: 'Staff Service', val: summary.avgStaffService },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101D2B]">Passenger Feedback &amp; Ratings</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Review passenger travel ratings across punctuality, cleanliness, comfort, and staff service.
        </p>
      </div>

      {/* Summary Averages */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {metricCards.map((m) => (
          <div key={m.label} className="bg-white rounded-2xl border border-slate-200/90 p-4">
            <div className="text-xs font-medium text-slate-500">{m.label}</div>
            <div className="text-xl font-bold text-[#101D2B] mt-1 flex items-center gap-1 tabular-nums">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{m.val ? Number(m.val).toFixed(1) : '0.0'}</span>
              <span className="text-xs font-normal text-slate-400">/ 5</span>
            </div>
          </div>
        ))}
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
            placeholder="Search review comments..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
        <select
          value={trainFilter}
          onChange={(e) => {
            setTrainFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Trains</option>
          {trains.map((t) => (
            <option key={t._id} value={t._id}>
              {t.trainNumber} — {t.trainName}
            </option>
          ))}
        </select>
        <select
          value={ratingFilter}
          onChange={(e) => {
            setRatingFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={r}>{r} Stars</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : items.length === 0 ? (
          <EmptyState title="No feedback records found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Train</th>
                  <th className="px-4 py-3">Overall</th>
                  <th className="px-4 py-3">Breakdown (P/Cl/Co/St)</th>
                  <th className="px-4 py-3">Comment</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-[#101D2B] text-xs whitespace-nowrap">
                      {f.trainId ? `${f.trainId.trainNumber} · ${f.trainId.trainName}` : 'Train'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {f.rating}/5
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {f.punctualityRating} / {f.cleanlinessRating} / {f.comfortRating} / {f.staffServiceRating}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 max-w-md">
                      {f.comment || <span className="text-slate-400 italic">No comment</span>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(f.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar meta={meta} onPageChange={setPage} />
      </div>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminFeedbackPage;
