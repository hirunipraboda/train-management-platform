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
import { Plus, Search, Pencil, Power } from 'lucide-react';

const emptyForm = {
  name: '',
  code: '',
  city: '',
  district: '',
  province: '',
  lineName: '',
  latitude: '',
  longitude: '',
  platformCount: 2,
  isMajorHub: false,
};

const AdminStationsPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getStations({ page, limit: 15, search });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load stations.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (st) => {
    setEditing(st);
    setForm({
      name: st.name || '',
      code: st.code || '',
      city: st.city || '',
      district: st.district || '',
      province: st.province || '',
      lineName: st.lineName || '',
      latitude: st.latitude ?? '',
      longitude: st.longitude ?? '',
      platformCount: st.platformCount || 2,
      isMajorHub: Boolean(st.isMajorHub),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.code.trim() || !form.city.trim() || !form.province.trim()) {
      setFormError('Station name, code, city, and province are required.');
      return;
    }
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setFormError('Valid latitude and longitude coordinates are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        latitude: lat,
        longitude: lng,
        platformCount: Number(form.platformCount) || 2,
      };
      if (editing) {
        await adminService.updateStation(editing._id, payload);
        showToast(`Updated station ${payload.name} (${payload.code}).`);
      } else {
        await adminService.createStation(payload);
        showToast(`Added station ${payload.name} (${payload.code}).`);
      }
      setModalOpen(false);
      fetchStations();
    } catch (err) {
      setFormError(err.message || 'Failed to save station.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!confirmTarget) return;
    setSaving(true);
    try {
      const nextActive = !confirmTarget.active;
      await adminService.toggleStationActive(confirmTarget._id, nextActive, false);
      showToast(`${nextActive ? 'Activated' : 'Deactivated'} station ${confirmTarget.name}.`);
      setConfirmTarget(null);
      fetchStations();
    } catch (err) {
      showToast(err.message || 'Cannot modify station status.', 'error');
      setConfirmTarget(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Railway Stations</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage station codes, geographical coordinates, and line assignments. Referenced stations are protected from accidental deletion.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Station</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by station name, code, city, or line..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <EmptyState title="No stations found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Station Name</th>
                  <th className="px-4 py-3">City / Province</th>
                  <th className="px-4 py-3">Coordinates</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-bold text-[#101D2B]">{st.code}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {st.name}
                      {st.lineName && (
                        <span className="block text-[11px] text-slate-400">{st.lineName}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs">
                      {st.city}, {st.province}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                      {Number(st.latitude).toFixed(4)}, {Number(st.longitude).toFixed(4)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={st.active ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(st)}
                          title="Edit Station"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(st)}
                          title={st.active ? 'Deactivate Station' : 'Activate Station'}
                          className={`p-1.5 rounded-lg border ${
                            st.active
                              ? 'border-red-200 text-red-600 hover:bg-red-50'
                              : 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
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
        title={editing ? `Edit Station — ${editing.name}` : 'Add Railway Station'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Station Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Ella"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Station Code *</label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="e.g. ELL"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Province *</label>
              <input
                type="text"
                required
                value={form.province}
                onChange={(e) => setForm({ ...form, province: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude *</label>
              <input
                type="number"
                step="any"
                required
                value={form.latitude}
                onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                placeholder="6.8667"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude *</label>
              <input
                type="number"
                step="any"
                required
                value={form.longitude}
                onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                placeholder="81.0466"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Railway Line</label>
              <input
                type="text"
                value={form.lineName}
                onChange={(e) => setForm({ ...form, lineName: e.target.value })}
                placeholder="e.g. Main Line"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Platforms</label>
              <input
                type="number"
                min="1"
                value={form.platformCount}
                onChange={(e) => setForm({ ...form, platformCount: e.target.value })}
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Station'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.active ? 'Deactivate Station?' : 'Activate Station?'}
        message={
          confirmTarget?.active
            ? `Stations referenced by active routes, schedules, or bookings are protected from deactivation.`
            : `Reactivate station ${confirmTarget?.name} (${confirmTarget?.code})?`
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

export default AdminStationsPage;
