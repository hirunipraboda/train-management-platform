import React, { useEffect, Suspense, lazy } from 'react';
import { useLiveTracking } from '../hooks/useLiveTracking';
import TrackingStatus from '../components/tracking/TrackingStatus';
import TrainList from '../components/tracking/TrainList';
import TrainDetails from '../components/tracking/TrainDetails';
import { MapErrorBoundary, MapLoader } from '../components/RouteSuspense';

const TrackingMap = lazy(() => import('../components/tracking/TrackingMap'));

const LiveTrackingPage = () => {
  const {
    trains,
    allTrains,
    routes,
    stations,
    statusMeta,
    selectedTrain,
    selectedTrainDetails,
    loading,
    error,
    lastUpdated,
    statusFilter,
    setStatusFilter,
    locationTypeFilter,
    setLocationTypeFilter,
    searchQuery,
    setSearchQuery,
    selectedRouteFilter,
    setSelectedRouteFilter,
    selectTrain,
    selectStation,
    clearSelection,
    refresh,
  } = useLiveTracking({ pollingInterval: 30000 });

  useEffect(() => {
    document.title = 'Live Train Tracking | TrainTrack Sri Lanka';
  }, []);

  return (
    <div className="bg-[#F5F7FA] min-h-[calc(100vh-64px)] pb-12">
      {/* Header Banner */}
      <div className="bg-[#081725] text-white py-8 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-400 text-xs font-semibold mb-2 border border-white/15">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Sri Lanka Railway Network
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Railway Tracking &amp; Operational Map
              </h1>
              <p className="text-slate-300 text-sm sm:text-base mt-1">
                Authorized GPS positions, station-reported updates, and Sri Lankan railway corridors.
              </p>
            </div>

            <div className="bg-[#102438] border border-white/10 rounded-xl p-3.5 max-w-sm text-xs text-slate-300">
              <div className="font-bold text-white mb-1">
                Data Transparency
              </div>
              <p className="text-slate-400 text-[11px] leading-relaxed">
                {statusMeta?.simulationEnabled
                  ? 'Development simulation mode is enabled. Positions are non-production estimates.'
                  : statusMeta?.trackingAvailable
                  ? 'Displaying verified GPS and station-reported operational records.'
                  : 'Live GPS tracking is currently unavailable. Station markers and route lines are shown.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        {/* Live Tracking Dashboard */}
        <TrackingStatus
          lastUpdated={lastUpdated}
          onRefresh={refresh}
          statusMeta={statusMeta}
          allTrains={allTrains}
          loading={loading}
        />

        {/* Error Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl p-3.5 mb-4 text-xs flex items-center justify-between">
            <span>{error}</span>
            <button
              type="button"
              onClick={refresh}
              className="text-xs font-semibold text-red-900 underline hover:text-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* 2-Column Responsive Workspace: Map + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
            <MapErrorBoundary height="620px">
              <Suspense fallback={<MapLoader height="620px" />}>
                <TrackingMap
                  trains={trains}
                  routes={routes}
                  stations={stations}
                  selectedTrain={selectedTrain}
                  onSelectTrain={selectTrain}
                  onSelectStation={selectStation}
                  height="620px"
                />
              </Suspense>
            </MapErrorBoundary>
            <div className="mt-2 text-[11px] text-slate-400 flex items-center justify-between px-1">
              <span>Click any train or station marker on the map to inspect details and data freshness.</span>
              <span className="font-mono">OpenStreetMap • Leaflet</span>
            </div>
          </div>

          <div className="lg:col-span-5 xl:col-span-4 h-[620px] flex flex-col">
            {selectedTrain ? (
              <TrainDetails
                train={selectedTrain}
                details={selectedTrainDetails}
                onClose={clearSelection}
              />
            ) : allTrains.length === 0 && !loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 h-full flex flex-col items-center justify-center text-center space-y-3">
                <h3 className="text-sm font-extrabold text-[#101D2B]">
                  Live GPS tracking is currently unavailable.
                </h3>
                <p className="text-xs text-slate-500 max-w-xs">
                  No authorized GPS feed or operational position records are currently active. Use the route planner to view scheduled railway information.
                </p>
              </div>
            ) : (
              <div className="flex flex-col h-full gap-2">
                {allTrains.some((t) => t.locationType === 'GPS') && (
                  <div className="bg-white rounded-xl border border-slate-200 px-3 py-2 flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-500">Source:</span>
                    <button
                      type="button"
                      onClick={() => setLocationTypeFilter('ALL')}
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        locationTypeFilter === 'ALL' ? 'bg-[#101D2B] text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      All
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocationTypeFilter('GPS')}
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        locationTypeFilter === 'GPS' ? 'bg-[#059669] text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      GPS-Tracked
                    </button>
                  </div>
                )}
                <div className="flex-1 min-h-0">
                  <TrainList
                    trains={trains}
                    allTrains={allTrains}
                    routes={routes}
                    selectedTrain={selectedTrain}
                    onSelectTrain={selectTrain}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                    searchQuery={searchQuery}
                    onSearchQueryChange={setSearchQuery}
                    selectedRouteFilter={selectedRouteFilter}
                    onRouteChange={setSelectedRouteFilter}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveTrackingPage;
