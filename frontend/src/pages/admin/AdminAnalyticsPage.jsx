import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import { HorizontalBarChart, VerticalBarChart, ToastBanner } from '../../components/admin/AdminUi';
import { Download, Filter, RefreshCw } from 'lucide-react';

const AdminAnalyticsPage = () => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminService.getAnalytics({ from, to });
      setData(res);
    } catch (err) {
      setToast({ message: err.message || 'Failed to load analytics.', type: 'error' });
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ['Section', 'Label', 'Count/Bookings', 'Passengers', 'Revenue (LKR)'],
      [
        'Booking Summary',
        'Total Bookings',
        data.bookingSummary?.totalBookings || 0,
        data.bookingSummary?.totalPassengersBooked || 0,
        data.bookingSummary?.totalPaidRevenue || 0,
      ],
      ['Booking Summary', 'Confirmed', data.bookingSummary?.confirmedBookings || 0, '', ''],
      ['Booking Summary', 'Cancelled', data.bookingSummary?.cancelledBookings || 0, '', ''],
      ...(data.routePopularity || []).map((r) => [
        'Route Popularity',
        r.route,
        r.bookings,
        r.passengers,
        r.revenue,
      ]),
      ...(data.trainUsage || []).map((t) => [
        'Train Usage',
        `${t.trainNumber} ${t.trainName}`,
        t.bookings,
        t.passengers,
        t.revenue,
      ]),
    ];

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `traintrack-analytics-${from || 'all'}-to-${to || 'now'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setToast({ message: 'Analytics CSV exported.', type: 'success' });
  };

  const summary = data?.bookingSummary || {};
  const fb = data?.feedbackSummary || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Reports &amp; Analytics</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Date-filtered operational metrics computed directly from MongoDB records.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!data}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101D2B] hover:bg-slate-800 text-white text-xs font-semibold disabled:opacity-50 self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-emerald-400" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Date Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <button
          type="button"
          onClick={loadAnalytics}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold h-[38px]"
        >
          <Filter className="w-3.5 h-3.5" />
          <span>Apply Range</span>
        </button>
        {(from || to) && (
          <button
            type="button"
            onClick={() => {
              setFrom('');
              setTo('');
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 h-[38px]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <div className="text-xs font-medium text-slate-500">Total Bookings</div>
              <div className="text-2xl font-bold text-[#101D2B] mt-1 tabular-nums">
                {(summary.totalBookings || 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {summary.confirmedBookings || 0} confirmed · {summary.cancelledBookings || 0} cancelled
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <div className="text-xs font-medium text-slate-500">Paid Revenue</div>
              <div className="text-2xl font-bold text-[#059669] mt-1 tabular-nums">
                LKR {(summary.totalPaidRevenue || 0).toLocaleString()}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {(summary.totalPassengersBooked || 0).toLocaleString()} passenger seats booked
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <div className="text-xs font-medium text-slate-500">Feedback Average</div>
              <div className="text-2xl font-bold text-[#101D2B] mt-1 tabular-nums">
                {fb.avgRating || 0} / 5
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{fb.totalReviews || 0} total reviews</div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <div className="text-xs font-medium text-slate-500">Issue Entries</div>
              <div className="text-2xl font-bold text-[#101D2B] mt-1 tabular-nums">
                {(data?.issueSummary || []).reduce((acc, i) => acc + (i.count || 0), 0)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Across all issue categories</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <h3 className="text-sm font-bold text-[#101D2B] mb-3">Route Popularity</h3>
              <HorizontalBarChart
                data={data?.routePopularity}
                labelKey="route"
                valueKey="bookings"
                color="#059669"
              />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <h3 className="text-sm font-bold text-[#101D2B] mb-3">Train Usage</h3>
              <HorizontalBarChart
                data={data?.trainUsage}
                labelKey="trainName"
                valueKey="bookings"
                color="#2563EB"
              />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <h3 className="text-sm font-bold text-[#101D2B] mb-3">Passenger Growth</h3>
              <VerticalBarChart
                data={data?.passengerGrowth}
                labelKey="date"
                valueKey="registrations"
                color="#059669"
              />
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5">
              <h3 className="text-sm font-bold text-[#101D2B] mb-3">Cancellation Trends</h3>
              <VerticalBarChart
                data={data?.cancellationTrends}
                labelKey="date"
                valueKey="cancellations"
                color="#DC2626"
              />
            </div>
          </div>
        </>
      )}

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
};

export default AdminAnalyticsPage;
