import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import {
  StatusBadge,
  AdminModal,
  ConfirmDialog,
  PaginationBar,
  TableSkeleton,
  EmptyState,
  ToastBanner,
} from '../../components/admin/AdminUi';
import { Search, Eye, ShieldOff, ShieldCheck } from 'lucide-react';

const AdminPassengersPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchPassengers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getPassengers({
        page,
        limit: 15,
        search,
        status: statusFilter,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load passengers.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    fetchPassengers();
  }, [fetchPassengers]);

  const openDetails = async (p) => {
    setDetailLoading(true);
    setDetailData({ passenger: p, bookings: [] });
    try {
      const res = await adminService.getPassengerDetail(p.id);
      setDetailData(res);
    } catch (err) {
      showToast(err.message || 'Failed to load passenger profile.', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    setUpdating(true);
    try {
      const nextStatus = statusTarget.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
      await adminService.updatePassengerStatus(statusTarget.id, nextStatus);
      showToast(
        `${nextStatus === 'SUSPENDED' ? 'Suspended' : 'Reactivated'} account for ${statusTarget.fullName}.`
      );
      setStatusTarget(null);
      fetchPassengers();
    } catch (err) {
      showToast(err.message || 'Failed to update account status.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-[#101D2B]">Passenger Accounts</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          View registered passenger profiles, booking counts, and manage account status. Credentials and tokens are never exposed.
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by passenger name, email, or phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <EmptyState title="No passenger accounts found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Passenger</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3">Bookings</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#101D2B]">{p.fullName}</div>
                      <div className="text-xs text-slate-400">{p.email}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.phone || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#101D2B] tabular-nums">
                      {p.bookingCount ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={p.status || 'ACTIVE'} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openDetails(p)}
                          title="View Profile & Booking History"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setStatusTarget(p)}
                          title={p.status === 'SUSPENDED' ? 'Reactivate Account' : 'Suspend Account'}
                          className={`p-1.5 rounded-lg border ${
                            p.status === 'SUSPENDED'
                              ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                              : 'border-red-200 text-red-600 hover:bg-red-50'
                          }`}
                        >
                          {p.status === 'SUSPENDED' ? (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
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
        open={Boolean(detailData)}
        onClose={() => setDetailData(null)}
        title={detailData?.passenger?.fullName || 'Passenger Profile'}
        subtitle={detailData?.passenger?.email || ''}
        maxWidth="max-w-2xl"
      >
        {detailData?.passenger && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 uppercase font-semibold">Phone</span>
                <p className="font-bold text-[#101D2B] mt-0.5">{detailData.passenger.phone || 'Not provided'}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 uppercase font-semibold">Account Status</span>
                <div className="mt-1">
                  <StatusBadge value={detailData.passenger.status || 'ACTIVE'} />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 uppercase font-semibold">Last Sign In</span>
                <p className="font-bold text-[#101D2B] mt-0.5">
                  {detailData.passenger.lastLoginAt
                    ? new Date(detailData.passenger.lastLoginAt).toLocaleString()
                    : 'Not recorded'}
                </p>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-[#101D2B] mb-2">
                Booking History ({detailData.bookings?.length || 0})
              </h4>
              {detailLoading ? (
                <p className="text-slate-400">Loading booking history...</p>
              ) : (detailData.bookings || []).length === 0 ? (
                <p className="text-slate-400">No bookings associated with this account.</p>
              ) : (
                <div className="space-y-2">
                  {detailData.bookings.map((b) => (
                    <div
                      key={b._id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <div>
                        <span className="font-bold text-[#101D2B]">{b.bookingReference}</span>
                        <span className="text-slate-500 ml-2">
                          {b.originStation?.name} → {b.destinationStation?.name} ({b.travelDate})
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#101D2B]">
                          LKR {(b.totalAmount || 0).toLocaleString()}
                        </span>
                        <StatusBadge value={b.bookingStatus} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.status === 'SUSPENDED' ? 'Reactivate Passenger?' : 'Suspend Passenger?'}
        message={
          statusTarget?.status === 'SUSPENDED'
            ? `Allow ${statusTarget.fullName} (${statusTarget.email}) to sign in and book tickets again?`
            : `Suspending ${statusTarget?.fullName} immediately blocks sign-in and invalidates active sessions.`
        }
        confirmLabel={statusTarget?.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend Account'}
        tone={statusTarget?.status === 'SUSPENDED' ? 'primary' : 'danger'}
        loading={updating}
        onConfirm={handleToggleStatus}
        onCancel={() => setStatusTarget(null)}
      />

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminPassengersPage;
