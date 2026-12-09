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
import { Plus, Search, Pencil, Power, Eye } from 'lucide-react';

const TRAIN_TYPES = ['Express', 'Intercity', 'Normal'];
const TRAIN_STATUSES = ['ON_TIME', 'DELAYED', 'CANCELLED', 'DISRUPTED'];

const emptyForm = {
  trainNumber: '',
  trainName: '',
  trainType: 'Express',
  operator: 'Sri Lanka Railways',
  status: 'ON_TIME',
};

const AdminTrainsPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [trainType, setTrainType] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [detailTarget, setDetailTarget] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchTrains = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getTrains({
        page,
        limit: 15,
        search,
        trainType,
        status: statusFilter,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load trains.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, trainType, statusFilter]);

  useEffect(() => {
    fetchTrains();
  }, [fetchTrains]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (train) => {
    setEditing(train);
    setForm({
      trainNumber: train.trainNumber || '',
      trainName: train.trainName || '',
      trainType: train.trainType || 'Express',
      operator: train.operator || 'Sri Lanka Railways',
      status: train.status || 'ON_TIME',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.trainNumber.trim() || !form.trainName.trim()) {
      setFormError('Train number and train name are required.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await adminService.updateTrain(editing._id, form);
        showToast(`Updated train ${form.trainNumber}.`);
      } else {
        await adminService.createTrain(form);
        showToast(`Added train ${form.trainNumber}.`);
      }
      setModalOpen(false);
      fetchTrains();
    } catch (err) {
      setFormError(err.message || 'Failed to save train.');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (train, newStatus) => {
    try {
      await adminService.updateTrainStatus(train._id, newStatus);
      showToast(`Updated ${train.trainNumber} status to ${newStatus.replace(/_/g, ' ')}.`);
      fetchTrains();
    } catch (err) {
      showToast(err.message || 'Failed to update status.', 'error');
    }
  };

  const handleToggleActive = async () => {
    if (!confirmTarget) return;
    setSaving(true);
    try {
      const nextActive = !confirmTarget.active;
      await adminService.toggleTrainActive(confirmTarget._id, nextActive);
      showToast(`${nextActive ? 'Activated' : 'Deactivated'} train ${confirmTarget.trainNumber}.`);
      setConfirmTarget(null);
      fetchTrains();
    } catch (err) {
      showToast(err.message || 'Action failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Train Fleet</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage Sri Lanka Railways locomotives, coach configurations, and operational statuses.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Train</span>
        </button>
      </div>

      {/* Filters */}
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
            placeholder="Search by train number or name..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
        <select
          value={trainType}
          onChange={(e) => {
            setTrainType(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Types</option>
          {TRAIN_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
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
          {TRAIN_STATUSES.map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <EmptyState title="No trains found" description="Try adjusting your filters or add a new train." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Number</th>
                  <th className="px-4 py-3">Train Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Classes</th>
                  <th className="px-4 py-3">Operational Status</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((train) => {
                  const classes = [...new Set((train.coachConfigurations || []).map((c) => c.trainClass))];
                  return (
                    <tr key={train._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 font-bold text-[#101D2B] tabular-nums">{train.trainNumber}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">{train.trainName}</td>
                      <td className="px-4 py-3 text-slate-600">{train.trainType}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {classes.length > 0 ? classes.join(', ') : 'Standard'}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Status for ${train.trainNumber}`}
                          value={train.status}
                          onChange={(e) => handleStatusChange(train, e.target.value)}
                          className="text-xs font-semibold rounded-lg border border-slate-200 px-2 py-1 bg-white text-slate-700"
                        >
                          {TRAIN_STATUSES.map((s) => (
                            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge value={train.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailTarget(train)}
                            title="View Details"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(train)}
                            title="Edit Train"
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmTarget(train)}
                            title={train.active ? 'Deactivate Train' : 'Activate Train'}
                            className={`p-1.5 rounded-lg border ${
                              train.active
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <PaginationBar meta={meta} onPageChange={setPage} />
      </div>

      {/* Add / Edit Modal */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Train ${editing.trainNumber}` : 'Add New Train'}
        subtitle="Uses the existing Train collection and default coach configurations."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Train Number *</label>
              <input
                type="text"
                required
                value={form.trainNumber}
                onChange={(e) => setForm({ ...form, trainNumber: e.target.value })}
                placeholder="e.g. 1005"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Train Type *</label>
              <select
                value={form.trainType}
                onChange={(e) => setForm({ ...form, trainType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {TRAIN_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Train Name *</label>
            <input
              type="text"
              required
              value={form.trainName}
              onChange={(e) => setForm({ ...form, trainName: e.target.value })}
              placeholder="e.g. Podi Menike Express"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Operator</label>
              <input
                type="text"
                value={form.operator}
                onChange={(e) => setForm({ ...form, operator: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Operational Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {TRAIN_STATUSES.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Train'}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Details Modal */}
      <AdminModal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget ? `${detailTarget.trainNumber} — ${detailTarget.trainName}` : ''}
        subtitle="Coach configuration & operational metadata"
      >
        {detailTarget && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[11px] uppercase text-slate-400 font-semibold">Type</span>
                <p className="font-semibold text-[#101D2B] mt-0.5">{detailTarget.trainType}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[11px] uppercase text-slate-400 font-semibold">Operator</span>
                <p className="font-semibold text-[#101D2B] mt-0.5">{detailTarget.operator}</p>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-bold uppercase text-slate-500 mb-2">Coach Configurations</h4>
              <div className="space-y-2">
                {(detailTarget.coachConfigurations || []).map((c, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                  >
                    <span className="font-bold text-[#101D2B]">{c.coachCode}</span>
                    <span className="text-slate-600">{c.trainClass} CLASS</span>
                    <span className="font-semibold text-[#059669]">{c.seatCount} seats</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.active ? 'Deactivate Train?' : 'Activate Train?'}
        message={
          confirmTarget?.active
            ? `Deactivating train ${confirmTarget.trainNumber} (${confirmTarget.trainName}) hides it from new schedules while preserving historical bookings.`
            : `Reactivate train ${confirmTarget?.trainNumber} (${confirmTarget?.trainName}) for active service?`
        }
        confirmLabel={confirmTarget?.active ? 'Deactivate' : 'Activate'}
        tone={confirmTarget?.active ? 'danger' : 'primary'}
        loading={saving}
        onConfirm={handleToggleActive}
        onCancel={() => setConfirmTarget(null)}
      />

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminTrainsPage;
