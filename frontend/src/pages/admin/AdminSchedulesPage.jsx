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
import { Plus, Search, Pencil, PauseCircle, PlayCircle } from 'lucide-react';

const STATUS_OPTIONS = ['ON_TIME', 'DELAYED', 'CANCELLED', 'DISRUPTED'];
const DAY_TOKENS = ['DAILY', 'WEEKDAYS', 'WEEKENDS', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

const AdminSchedulesPage = () => {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({});
  const [trains, setTrains] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [routeFilter, setRouteFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    scheduleCode: '',
    trainId: '',
    routeId: '',
    departureTime: '06:00',
    arrivalTime: '09:30',
    arrivalDayOffset: 0,
    operatingDays: ['DAILY'],
    status: 'ON_TIME',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [confirmTarget, setConfirmTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    Promise.all([
      adminService.getTrains({ limit: 100 }),
      adminService.getRoutes({ limit: 100 }),
    ])
      .then(([tRes, rRes]) => {
        setTrains(tRes.items || []);
        setRoutes(rRes.items || []);
      })
      .catch(() => {});
  }, []);

  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getSchedules({
        page,
        limit: 15,
        search,
        routeId: routeFilter,
        status: statusFilter,
      });
      setItems(res.items);
      setMeta(res.meta);
    } catch (err) {
      showToast(err.message || 'Failed to load schedules.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, search, routeFilter, statusFilter]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      scheduleCode: '',
      trainId: trains[0]?._id || '',
      routeId: routes[0]?._id || '',
      departureTime: '06:00',
      arrivalTime: '09:30',
      arrivalDayOffset: 0,
      operatingDays: ['DAILY'],
      status: 'ON_TIME',
    });
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (sch) => {
    setEditing(sch);
    setForm({
      scheduleCode: sch.scheduleCode || '',
      trainId: sch.trainId?._id || sch.trainId || '',
      routeId: sch.routeId?._id || sch.routeId || '',
      departureTime: sch.departureTime || '06:00',
      arrivalTime: sch.arrivalTime || '09:30',
      arrivalDayOffset: sch.arrivalDayOffset || 0,
      operatingDays: sch.operatingDays?.length ? sch.operatingDays : ['DAILY'],
      status: sch.status || 'ON_TIME',
    });
    setFormError('');
    setModalOpen(true);
  };

  const toggleDayToken = (token) => {
    setForm((prev) => {
      if (token === 'DAILY') return { ...prev, operatingDays: ['DAILY'] };
      const current = prev.operatingDays.filter((d) => d !== 'DAILY');
      const exists = current.includes(token);
      const next = exists ? current.filter((d) => d !== token) : [...current, token];
      return { ...prev, operatingDays: next.length ? next : ['DAILY'] };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!form.trainId || !form.routeId || !form.departureTime || !form.arrivalTime) {
      setFormError('Train, route, departure time, and arrival time are required.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        scheduleCode: form.scheduleCode.trim() || undefined,
        arrivalDayOffset: Number(form.arrivalDayOffset) || 0,
      };
      if (editing) {
        await adminService.updateSchedule(editing._id, payload);
        showToast('Schedule updated.');
      } else {
        await adminService.createSchedule(payload);
        showToast('Schedule created.');
      }
      setModalOpen(false);
      fetchSchedules();
    } catch (err) {
      setFormError(err.message || 'Failed to save schedule.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSuspend = async () => {
    if (!confirmTarget) return;
    setSaving(true);
    try {
      const nextSuspended = !confirmTarget.suspended;
      await adminService.toggleScheduleSuspended(
        confirmTarget._id,
        nextSuspended,
        nextSuspended ? 'Suspended by administrator' : ''
      );
      showToast(nextSuspended ? 'Schedule suspended.' : 'Schedule resumed.');
      setConfirmTarget(null);
      fetchSchedules();
    } catch (err) {
      showToast(err.message || 'Failed to update schedule.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Timetables &amp; Schedules</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage departure/arrival timings, operating days, and schedule suspensions with backend conflict validation.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Schedule</span>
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
            placeholder="Search by train name, number, or schedule code..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#059669]"
          />
        </div>
        <select
          value={routeFilter}
          onChange={(e) => {
            setRouteFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-700 bg-white max-w-xs"
        >
          <option value="">All Routes</option>
          {routes.map((r) => (
            <option key={r._id} value={r._id}>
              {r.originStation?.name} → {r.destinationStation?.name}
            </option>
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
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : items.length === 0 ? (
          <EmptyState title="No schedules found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Train</th>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Timing</th>
                  <th className="px-4 py-3">Operating Days</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((sch) => (
                  <tr key={sch._id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#101D2B]">
                        {sch.trainId?.trainNumber} · {sch.trainId?.trainName || 'Train'}
                      </div>
                      {sch.scheduleCode && (
                        <div className="text-[11px] text-slate-400">{sch.scheduleCode}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {sch.routeId?.originStation?.name || '—'} → {sch.routeId?.destinationStation?.name || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#101D2B] tabular-nums">
                      {sch.departureTime} → {sch.arrivalTime}
                      {sch.arrivalDayOffset > 0 && (
                        <span className="ml-1 text-[10px] text-blue-600">+{sch.arrivalDayOffset}d</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {(sch.operatingDays || []).join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge value={sch.status} />
                        {sch.suspended && <StatusBadge value="SUSPENDED" />}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(sch)}
                          title="Edit Schedule"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(sch)}
                          title={sch.suspended ? 'Resume Schedule' : 'Suspend Schedule'}
                          className={`p-1.5 rounded-lg border ${
                            sch.suspended
                              ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50'
                              : 'border-amber-200 text-amber-600 hover:bg-amber-50'
                          }`}
                        >
                          {sch.suspended ? (
                            <PlayCircle className="w-3.5 h-3.5" />
                          ) : (
                            <PauseCircle className="w-3.5 h-3.5" />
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
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Train Schedule' : 'Create Train Schedule'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Route *</label>
              <select
                required
                value={form.routeId}
                onChange={(e) => setForm({ ...form, routeId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="">Select route</option>
                {routes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.originStation?.name} → {r.destinationStation?.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Departure (HH:mm) *</label>
              <input
                type="time"
                required
                value={form.departureTime}
                onChange={(e) => setForm({ ...form, departureTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Arrival (HH:mm) *</label>
              <input
                type="time"
                required
                value={form.arrivalTime}
                onChange={(e) => setForm({ ...form, arrivalTime: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Operating Days</label>
            <div className="flex flex-wrap gap-1.5">
              {DAY_TOKENS.map((token) => {
                const active = form.operatingDays.includes(token);
                return (
                  <button
                    key={token}
                    type="button"
                    onClick={() => toggleDayToken(token)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                      active
                        ? 'bg-[#101D2B] text-white border-[#101D2B]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {token}
                  </button>
                );
              })}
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
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </AdminModal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={confirmTarget?.suspended ? 'Resume Schedule?' : 'Suspend Schedule?'}
        message={
          confirmTarget?.suspended
            ? 'This schedule will resume normal operation for upcoming trips.'
            : 'Suspending this schedule prevents new bookings while keeping existing reservations intact.'
        }
        confirmLabel={confirmTarget?.suspended ? 'Resume' : 'Suspend'}
        tone={confirmTarget?.suspended ? 'primary' : 'danger'}
        loading={saving}
        onConfirm={handleToggleSuspend}
        onCancel={() => setConfirmTarget(null)}
      />

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminSchedulesPage;
