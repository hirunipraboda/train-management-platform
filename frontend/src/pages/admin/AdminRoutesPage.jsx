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
import { Plus, Search, Pencil, Power, Eye, Trash2 } from 'lucide-react';

const AdminRoutesPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [trains, setTrains] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    routeCode: '',
    routeName: '',
    trainId: '',
    originStation: '',
    destinationStation: '',
    duration: '',
    distance: '',
    stops: [],
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [detailTarget, setDetailTarget] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchLookups = useCallback(async () => {
    try {
      const [tRes, sRes] = await Promise.all([
        adminService.getTrains({ limit: 100 }),
        adminService.getStations({ limit: 100 }),
      ]);
      setTrains(tRes.items || []);
      setStations(sRes.items || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchRoutes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getRoutes({ page, limit: 15, search });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load routes.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    fetchLookups();
  }, [fetchLookups]);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      routeCode: '',
      routeName: '',
      trainId: trains[0]?._id || '',
      originStation: stations[0]?._id || '',
      destinationStation: stations[1]?._id || '',
      duration: '3h 30m',
      distance: 120,
      stops: [],
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (route) => {
    setEditing(route);
    setForm({
      routeCode: route.routeCode || '',
      routeName: route.routeName || '',
      trainId: route.trainId?._id || route.trainId || '',
      originStation: route.originStation?._id || route.originStation || '',
      destinationStation: route.destinationStation?._id || route.destinationStation || '',
      duration: route.duration || '',
      distance: route.distance ?? '',
      stops: (route.stops || []).map((s, idx) => ({
        station: s.station?._id || s.station || '',
        stopOrder: s.stopOrder || idx + 1,
        arrivalTime: s.arrivalTime || '',
        departureTime: s.departureTime || '',
        distanceFromOrigin: s.distanceFromOrigin ?? 0,
      })),
    });
    setFormError('');
    setModalOpen(true);
  };

  const addStopRow = () => {
    setForm((prev) => ({
      ...prev,
      stops: [
        ...prev.stops,
        {
          station: stations[0]?._id || '',
          stopOrder: prev.stops.length + 1,
          arrivalTime: '',
          departureTime: '',
          distanceFromOrigin: 0,
        },
      ],
    }));
  };

  const updateStopRow = (idx, key, val) => {
    setForm((prev) => {
      const next = [...prev.stops];
      next[idx] = { ...next[idx], [key]: val };
      return { ...prev, stops: next };
    });
  };

  const removeStopRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      stops: prev.stops.filter((_, i) => i !== idx).map((s, i) => ({ ...s, stopOrder: i + 1 })),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.trainId || !form.originStation || !form.destinationStation) {
      setFormError('Train, origin station, and destination station are required.');
      return;
    }
    if (form.originStation === form.destinationStation) {
      setFormError('Origin and destination stations must be different.');
      return;
    }

    const builtStops =
      form.stops.length >= 2
        ? form.stops.map((s, idx) => ({
            station: s.station,
            stopOrder: idx + 1,
            arrivalTime: s.arrivalTime || '',
            departureTime: s.departureTime || '',
            distanceFromOrigin: Number(s.distanceFromOrigin) || 0,
          }))
        : [
            { station: form.originStation, stopOrder: 1, distanceFromOrigin: 0 },
            {
              station: form.destinationStation,
              stopOrder: 2,
              distanceFromOrigin: Number(form.distance) || 0,
            },
          ];

    setSaving(true);
    try {
      const payload = {
        routeCode: form.routeCode.trim() || undefined,
        routeName: form.routeName.trim(),
        trainId: form.trainId,
        originStation: form.originStation,
        destinationStation: form.destinationStation,
        duration: form.duration.trim() || '2h 00m',
        distance: Number(form.distance) || 0,
        stops: builtStops,
      };
      if (editing) {
        await adminService.updateRoute(editing._id, payload);
        showToast('Route updated successfully.');
      } else {
        await adminService.createRoute(payload);
        showToast('Route created successfully.');
      }
      setModalOpen(false);
      fetchRoutes();
    } catch (err) {
      setFormError(err.message || 'Failed to save route.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!confirmTarget) return;
    setSaving(true);
    try {
      const nextActive = !confirmTarget.active;
      await adminService.toggleRouteActive(confirmTarget._id, nextActive);
      showToast(`${nextActive ? 'Activated' : 'Deactivated'} route.`);
      setConfirmTarget(null);
      fetchRoutes();
    } catch (err) {
      showToast(err.message || 'Failed to update route.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Railway Routes</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure origin, destination, intermediate station stops, distances, and assigned trains.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Route</span>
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
            placeholder="Search by route name or code..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <EmptyState title="No routes found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Assigned Train</th>
                  <th className="px-4 py-3">Corridor</th>
                  <th className="px-4 py-3">Distance / Duration</th>
                  <th className="px-4 py-3">Stops</th>
                  <th className="px-4 py-3">State</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#101D2B]">{r.routeName || r.routeCode || 'Unnamed Route'}</div>
                      {r.routeCode && <div className="text-[11px] text-slate-400">{r.routeCode}</div>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {r.trainId ? `${r.trainId.trainNumber} · ${r.trainId.trainName}` : '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {r.originStation?.name || '—'} → {r.destinationStation?.name || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {r.distance} km · {r.duration}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular-nums">
                      {(r.stops || []).length} stops
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={r.active ? 'ACTIVE' : 'INACTIVE'} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailTarget(r)}
                          title="View Stops"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(r)}
                          title="Edit Route"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(r)}
                          title={r.active ? 'Deactivate Route' : 'Activate Route'}
                          className={`p-1.5 rounded-lg border ${
                            r.active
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

      {/* Add / Edit Modal */}
      <AdminModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Route' : 'Create Railway Route'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Route Name</label>
              <input
                type="text"
                value={form.routeName}
                onChange={(e) => setForm({ ...form, routeName: e.target.value })}
                placeholder="e.g. Colombo Fort – Badulla Main Line"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Route Code</label>
              <input
                type="text"
                value={form.routeCode}
                onChange={(e) => setForm({ ...form, routeCode: e.target.value.toUpperCase() })}
                placeholder="e.g. ML-BAD-01"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Train *</label>
              <select
                required
                value={form.trainId}
                onChange={(e) => setForm({ ...form, trainId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Select train</option>
                {trains.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.trainNumber} — {t.trainName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Origin Station *</label>
              <select
                required
                value={form.originStation}
                onChange={(e) => setForm({ ...form, originStation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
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
                required
                value={form.destinationStation}
                onChange={(e) => setForm({ ...form, destinationStation: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Select destination</option>
                {stations.map((s) => (
                  <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Duration *</label>
              <input
                type="text"
                required
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="e.g. 3h 15m"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Distance (KM) *</label>
              <input
                type="number"
                min="1"
                required
                value={form.distance}
                onChange={(e) => setForm({ ...form, distance: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">
                Intermediate &amp; Terminal Stops (optional — auto-built from Origin/Destination if empty)
              </label>
              <button
                type="button"
                onClick={addStopRow}
                className="text-xs font-semibold text-[#059669] hover:underline"
              >
                + Add Stop
              </button>
            </div>
            {form.stops.map((stop, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <span className="col-span-1 text-xs font-bold text-slate-400">#{idx + 1}</span>
                <select
                  value={stop.station}
                  onChange={(e) => updateStopRow(idx, 'station', e.target.value)}
                  className="col-span-6 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  {stations.map((s) => (
                    <option key={s._id} value={s._id}>{s.name} ({s.code})</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="0"
                  value={stop.distanceFromOrigin}
                  onChange={(e) => updateStopRow(idx, 'distanceFromOrigin', e.target.value)}
                  placeholder="KM"
                  className="col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                />
                <button
                  type="button"
                  onClick={() => removeStopRow(idx)}
                  className="col-span-2 p-1.5 rounded-lg text-red-500 hover:bg-red-50 flex justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Route'}
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Stop Timeline Detail Modal */}
      <AdminModal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={detailTarget?.routeName || 'Route Stop Sequence'}
        subtitle={`${detailTarget?.distance || 0} km · ${detailTarget?.duration || ''}`}
      >
        {detailTarget && (
          <div className="space-y-2">
            {(detailTarget.stops || []).map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
              >
                <span className="font-bold text-[#101D2B]">
                  {s.stopOrder}. {s.station?.name || 'Station'} ({s.station?.code || '—'})
                </span>
                <span className="text-slate-500 tabular-nums">{s.distanceFromOrigin ?? 0} km</span>
              </div>
            ))}
          </div>
        )}
      </AdminModal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.active ? 'Deactivate Route?' : 'Activate Route?'}
        message={`Are you sure you want to ${confirmTarget?.active ? 'deactivate' : 'reactivate'} this railway route?`}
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

export default AdminRoutesPage;
