import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import {
  AdminModal,
  ConfirmDialog,
  PaginationBar,
  TableSkeleton,
  EmptyState,
  ToastBanner,
} from '../../components/admin/AdminUi';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';

const CLASSES = ['FIRST', 'SECOND', 'THIRD'];
const PASSENGER_TYPES = ['ADULT', 'CHILD'];

const AdminFaresPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    originStation: '',
    destinationStation: '',
    trainClass: 'SECOND',
    passengerType: 'ADULT',
    amount: '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    adminService
      .getStations({ limit: 100 })
      .then((res) => setStations(res.items || []))
      .catch(() => {});
  }, []);

  const fetchFares = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getFares({
        page,
        limit: 15,
        search,
        trainClass: classFilter,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load fares.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, classFilter]);

  useEffect(() => {
    fetchFares();
  }, [fetchFares]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      originStation: stations[0]?._id || '',
      destinationStation: stations[1]?._id || '',
      trainClass: 'SECOND',
      passengerType: 'ADULT',
      amount: '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (fare) => {
    setEditing(fare);
    setForm({
      originStation: fare.originStation?._id || fare.originStation || '',
      destinationStation: fare.destinationStation?._id || fare.destinationStation || '',
      trainClass: fare.trainClass || 'SECOND',
      passengerType: fare.passengerType || 'ADULT',
      amount: fare.amount ?? '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.originStation || !form.destinationStation) {
      setFormError('Origin and destination stations are required.');
      return;
    }
    if (form.originStation === form.destinationStation) {
      setFormError('Origin and destination must be different.');
      return;
    }
    const amt = Number(form.amount);
    if (!Number.isFinite(amt) || amt < 0) {
      setFormError('Enter a valid non-negative LKR fare amount.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        await adminService.updateFare(editing._id, {
          amount: amt,
          trainClass: form.trainClass,
          passengerType: form.passengerType,
        });
        showToast('Fare updated (historical bookings remain unchanged).');
      } else {
        await adminService.createFare({ ...form, amount: amt });
        showToast('Fare record created.');
      }
      setModalOpen(false);
      fetchFares();
    } catch (err) {
      setFormError(err.message || 'Failed to save fare.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await adminService.deleteFare(deleteTarget._id);
      showToast('Fare record deleted.');
      setDeleteTarget(null);
      fetchFares();
    } catch (err) {
      showToast(err.message || 'Failed to delete fare.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Fare Tariffs (LKR)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure Sri Lanka Railways ticket fares by station pair, coach class, and passenger type. Updates never alter historical booking amounts.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Fare</span>
        </button>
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
            placeholder="Search by origin or destination station..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
        <select
          value={classFilter}
          onChange={(e) => {
            setClassFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white"
        >
          <option value="">All Classes</option>
          {CLASSES.map((c) => (
            <option key={c} value={c}>{c} CLASS</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : items.length === 0 ? (
          <EmptyState title="No fare records found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Origin</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Class</th>
                  <th className="px-4 py-3">Passenger Type</th>
                  <th className="px-4 py-3">Fare (LKR)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {f.originStation?.name || '—'} ({f.originStation?.code || '—'})
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {f.destinationStation?.name || '—'} ({f.destinationStation?.code || '—'})
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{f.trainClass}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{f.passengerType}</td>
                    <td className="px-4 py-3 font-bold text-[#059669] tabular-nums">
                      LKR {Number(f.amount || 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(f)}
                          title="Edit Fare"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(f)}
                          title="Delete Fare"
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Fare Tariff' : 'Add Fare Tariff'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Origin Station *</label>
              <select
                disabled={Boolean(editing)}
                required
                value={form.originStation}
                onChange={(e) => setForm({ ...form, originStation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100"
              >
                <option value="">Select origin</option>
                {stations.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Station *</label>
              <select
                disabled={Boolean(editing)}
                required
                value={form.destinationStation}
                onChange={(e) => setForm({ ...form, destinationStation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white disabled:bg-slate-100"
              >
                <option value="">Select destination</option>
                {stations.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Train Class *</label>
              <select
                value={form.trainClass}
                onChange={(e) => setForm({ ...form, trainClass: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Passenger Type *</label>
              <select
                value={form.passengerType}
                onChange={(e) => setForm({ ...form, passengerType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {PASSENGER_TYPES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fare Amount (LKR) *</label>
              <input
                type="number"
                min="0"
                step="1"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="e.g. 1200"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Fare'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Fare Tariff?"
        message={`Remove the ${deleteTarget?.trainClass} (${deleteTarget?.passengerType}) fare between ${deleteTarget?.originStation?.name} and ${deleteTarget?.destinationStation?.name}?`}
        confirmLabel="Delete Fare"
        tone="danger"
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminFaresPage;
