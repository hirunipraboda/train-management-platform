import React, { useState, useCallback, Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import {
  Radio,
  ArrowRight,
  Search,
  RotateCcw,
  RefreshCw,
  MapPin,
  Train,
  AlertCircle,
} from 'lucide-react';
import ScrollReveal from '../ScrollReveal';
import { useLiveTracking } from '../../hooks/useLiveTracking';
import { MapErrorBoundary, MapLoader } from '../RouteSuspense';

const TrackingMap = lazy(() => import('../tracking/TrackingMap'));

const LiveTrackingSection = () => {
  const [mapInView, setMapInView] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const handleMapVisible = useCallback(() => {
    setMapInView(true);
  }, []);

  const {
    trains: liveTrains,
    routes: trackingRoutes,
    stations: trackingStations,
    statusMeta,
    selectedTrain,
    selectTrain,
    searchQuery,
    setSearchQuery,
    selectedRouteFilter,
    setSelectedRouteFilter,
    refresh,
    loading,
  } = useLiveTracking({ pollingInterval: 30000, enabled: mapInView });

  return (
    <section className="bg-[#0B1928] text-white py-14 sm:py-16 border-y border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal
          deferMount
          onVisible={handleMapVisible}
          placeholder={
            <div className="rounded-3xl bg-[#102438] border border-white/10 p-6 sm:p-8 space-y-4 animate-pulse">
              <div className="h-6 w-56 bg-white/10 rounded" />
              <div className="h-[460px] w-full bg-white/5 rounded-2xl" />
            </div>
          }
        >
          <div className="space-y-6">
            {/* Section Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-xs font-semibold text-emerald-300 uppercase tracking-wide">
                  <Radio className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Live Railway Tracking</span>
                </div>
                <h2 className="text-[clamp(1.75rem,3vw,2.5rem)] font-bold text-white leading-[1.2] tracking-[-0.015em]">
                  Follow the Railway Journey
                </h2>
                <p className="text-[15px] sm:text-base font-normal text-slate-300 leading-[1.65]">
                  Explore available train positions and railway corridors across Sri Lanka.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFocusTrigger((prev) => prev + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold leading-none text-white transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Recenter</span>
                </button>

                <button
                  type="button"
                  onClick={refresh}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-semibold leading-none text-white transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-blue-300 ${loading ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>

                <Link
                  to="/live-tracking"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold leading-none rounded-xl transition-colors shadow-sm"
                >
                  <span>Full Screen Map</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Map + Compact Control Panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Large Interactive Map */}
              <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-white/10 bg-[#102438]">
                <MapErrorBoundary height="460px" dark>
                  <Suspense fallback={<MapLoader height="460px" dark />}>
                    <TrackingMap
                      trains={liveTrains}
                      routes={trackingRoutes}
                      stations={trackingStations}
                      selectedTrain={selectedTrain}
                      onSelectTrain={selectTrain}
                      focusTrigger={focusTrigger}
                      height="460px"
                    />
                  </Suspense>
                </MapErrorBoundary>
              </div>

              {/* Compact Information & Filter Panel */}
              <div className="lg:col-span-4 rounded-2xl bg-[#102438] border border-white/10 p-4 sm:p-5 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  {/* Searchable Train Selector */}
                  <div className="space-y-2">
                    <label className="text-[13px] font-medium text-slate-300 block">
                      Find Train or Station
                    </label>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Train #, name, or station..."
                        className="w-full h-11 pl-9 pr-3 rounded-xl bg-[#081725] border border-white/15 text-sm font-normal text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>

                  {/* Railway Line Filter */}
                  <div className="space-y-2">
                    <label className="text-[13px] font-medium text-slate-300 block">
                      Railway Line Filter
                    </label>
                    <select
                      value={selectedRouteFilter}
                      onChange={(e) => setSelectedRouteFilter(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-[#081725] border border-white/15 text-sm font-normal text-white focus:outline-none focus:border-emerald-400"
                    >
                      <option value="">All Railway Lines</option>
                      {trackingRoutes.map((route) => (
                        <option key={route.id || route._id} value={route.id || route._id}>
                          {route.name || route.routeName}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Operational Feed Status */}
                  <div className="p-3.5 rounded-xl bg-[#081725]/80 border border-white/10 text-[13px] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200">
                        Tracked Trains ({liveTrains.length})
                      </span>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          statusMeta?.trackingAvailable
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-700/80 text-slate-300'
                        }`}
                      >
                        {statusMeta?.trackingAvailable ? 'Verified Feed' : 'Data Unavailable'}
                      </span>
                    </div>
                    <p className="text-[13px] font-normal text-slate-400 leading-relaxed">
                      {statusMeta?.trackingAvailable
                        ? 'Displaying verified GPS or station-reported train updates.'
                        : 'Live GPS tracking is currently unavailable. Station markers and railway corridors remain interactive.'}
                    </p>
                  </div>

                  {/* Selected Train Details or Train List */}
                  {selectedTrain ? (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-emerald-300">
                          #{selectedTrain.trainNumber}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-white">
                          {selectedTrain.locationType === 'GPS'
                            ? 'GPS'
                            : selectedTrain.locationType === 'STATION_REPORTED'
                            ? 'Station Reported'
                            : selectedTrain.operationalStatus || 'Status'}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-white">
                        {selectedTrain.trainName || `Train #${selectedTrain.trainNumber}`}
                      </div>
                      {selectedTrain.routeName && (
                        <div className="text-slate-300 text-[11px]">{selectedTrain.routeName}</div>
                      )}
                      {selectedTrain.currentStation && (
                        <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 pt-1">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>At: {selectedTrain.currentStation}</span>
                        </div>
                      )}
                    </div>
                  ) : liveTrains.length === 0 ? (
                    <div className="p-3.5 rounded-xl bg-[#081725]/60 border border-white/10 flex items-start gap-2.5 text-xs text-slate-300">
                      <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span>
                        No verified live GPS or station-reported train positions are active right now.
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {liveTrains.slice(0, 5).map((train) => (
                        <button
                          key={train.id || train.trainNumber}
                          type="button"
                          onClick={() => selectTrain(train)}
                          className="w-full text-left p-2.5 rounded-xl bg-[#081725]/70 hover:bg-[#081725] border border-white/10 hover:border-emerald-400/40 transition-all text-xs flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">
                              {train.trainName || `Train #${train.trainNumber}`}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {train.currentStation || train.routeName || `#${train.trainNumber}`}
                            </div>
                          </div>
                          <Train className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
};

export default LiveTrackingSection;
