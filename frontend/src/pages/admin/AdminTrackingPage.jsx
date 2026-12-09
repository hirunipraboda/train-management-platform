import React, { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { trackingService } from '../../services/trackingService';
import { stationService } from '../../services/stationService';
import { StatusBadge } from '../../components/admin/AdminUi';
import { MapErrorBoundary, MapLoader } from '../../components/RouteSuspense';
import { RefreshCw, Radio, AlertCircle } from 'lucide-react';

const TrackingMap = lazy(() => import('../../components/tracking/TrackingMap'));

const AdminTrackingPage = () => {
  const [trains, setTrains] = useState([]);
  const [stations, setStations] = useState([]);
  const [selectedTrain, setSelectedTrain] = useState(null);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTracking = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [trackRes, stationRes] = await Promise.all([
        trackingService.getLiveTrains(),
        stationService.getStations(),
      ]);
      const list = Array.isArray(trackRes?.trains)
        ? trackRes.trains
        : Array.isArray(trackRes)
          ? trackRes
          : [];
      setTrains(list);
      setMeta(trackRes?.meta || {});
      setStations(Array.isArray(stationRes) ? stationRes : []);
    } catch (err) {
      setError(err.message || 'Unable to load live tracking telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTracking();
    const interval = setInterval(loadTracking, 20000);
    return () => clearInterval(interval);
  }, [loadTracking]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#101D2B]">Live Railway Tracking Monitor</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time telemetry map powered by OpenStreetMap &amp; React-Leaflet. Position sources (GPS, Station-Reported, Estimated, Stale) are explicitly labeled.
          </p>
        </div>
        <button
          type="button"
          onClick={loadTracking}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/90 overflow-hidden h-[540px] relative">
          <MapErrorBoundary height="540px">
            <Suspense fallback={<MapLoader height="540px" />}>
              <TrackingMap
                trains={trains}
                stations={stations}
                selectedTrain={selectedTrain}
                onSelectTrain={setSelectedTrain}
                height="540px"
                showLegend
                showRecenterButton
              />
            </Suspense>
          </MapErrorBoundary>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/90 flex flex-col h-[540px] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#059669]" />
              <h3 className="text-sm font-bold text-[#101D2B]">
                Tracked Trains ({trains.length})
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              {meta?.trackingAvailable === false ? 'No active GPS feed' : 'Live Feed'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {trains.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-sm font-semibold text-[#101D2B]">No active telemetry records</p>
                <p className="text-xs text-slate-500">
                  Simulated coordinates are not fabricated when no GPS or station-reported updates exist.
                </p>
              </div>
            ) : (
              trains.map((t) => {
                const isSel = selectedTrain && (selectedTrain.id === t.id || selectedTrain.trainNumber === t.trainNumber);
                return (
                  <button
                    key={t.id || t.trainNumber}
                    type="button"
                    onClick={() => setSelectedTrain(t)}
                    className={`w-full text-left px-5 py-3.5 transition-colors hover:bg-slate-50 ${
                      isSel ? 'bg-emerald-50/60 border-l-4 border-[#059669]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#101D2B]">
                        {t.trainNumber} · {t.trainName}
                      </span>
                      <StatusBadge value={t.status || 'ON_TIME'} />
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                      <span>Source: {t.sourceType || t.trackingSource || 'Reported'}</span>
                      <span>
                        {t.lastUpdated ? new Date(t.lastUpdated).toLocaleTimeString() : '—'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminTrackingPage;
