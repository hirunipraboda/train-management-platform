import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { stationService } from '../services/stationService';
import { tripService } from '../services/tripService';
import StationSearchSelect from '../components/routes/StationSearchSelect';
import JourneyResultCard from '../components/routes/JourneyResultCard';
import JourneySkeletonCard from '../components/routes/JourneySkeletonCard';
import {
  Search,
  Train,
  Calendar,
  ArrowRightLeft,
  ArrowRight,
  AlertCircle,
  Loader2,
  Info,
  RefreshCw,
  ArrowUpDown,
  Filter,
  Clock,
} from 'lucide-react';

const getTodayColomboStr = () => {
  const now = new Date();
  const colombo = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return colombo.toISOString().split('T')[0];
};

const RoutesPage = () => {
  const todayStr = useMemo(() => getTodayColomboStr(), []);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFrom = searchParams.get('from') || 'Colombo Fort';
  const initialTo = searchParams.get('to') || 'Kandy';
  const initialDate = searchParams.get('date') || todayStr;
  const initialType = searchParams.get('trainType') || searchParams.get('type') || '';

  const [stations, setStations] = useState([]);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate);
  const [trainTypeFilter, setTrainTypeFilter] = useState(initialType);

  const [journeys, setJourneys] = useState([]);
  const [searchMeta, setSearchMeta] = useState(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorNotice, setErrorNotice] = useState('');
  const [expandedStops, setExpandedStops] = useState({});

  // Results sorting & refinement controls
  const [sortBy, setSortBy] = useState('departureTime');
  const [resultTypeFilter, setResultTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Track last executed search criteria for summary
  const [activeQuery, setActiveQuery] = useState({
    from: initialFrom,
    to: initialTo,
    date: initialDate,
    type: initialType,
  });

  useEffect(() => {
    stationService
      .getAllStations()
      .then((data) => setStations(data))
      .catch((err) => {
        console.error(err);
        setErrorNotice(err.message || 'Unable to load railway stations from the server.');
      });
  }, []);

  const fetchTrips = useCallback(async (origin, dest, travelDate, serviceType) => {
    if (!origin || !dest) {
      setErrorNotice('Please select both departure and destination stations.');
      return;
    }
    if (origin.trim().toLowerCase() === dest.trim().toLowerCase()) {
      setErrorNotice('Departure and destination stations cannot be the same.');
      return;
    }

    setLoading(true);
    setErrorNotice('');
    try {
      const { journeys: results, meta } = await tripService.searchTrips({
        from: origin,
        to: dest,
        date: travelDate,
        type: serviceType,
      });
      setJourneys(results);
      setSearchMeta(meta);
      setActiveQuery({ from: origin, to: dest, date: travelDate, type: serviceType });
      setResultTypeFilter('');
      setStatusFilter('');
      setHasLoaded(true);
    } catch (err) {
      setJourneys([]);
      setSearchMeta(null);
      setHasLoaded(false);
      setErrorNotice(
        err.message || 'Unable to retrieve train schedules from the server. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrips(initialFrom, initialTo, initialDate, initialType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSwapStations = () => {
    setFrom(to);
    setTo(from);
    setErrorNotice('');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (loading) return;
    if (!from || !to) {
      setErrorNotice('Please select both departure and destination stations.');
      return;
    }
    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      setErrorNotice('Departure and destination stations cannot be the same.');
      return;
    }
    const nextParams = { from, to };
    if (date) nextParams.date = date;
    if (trainTypeFilter) nextParams.type = trainTypeFilter;
    setSearchParams(nextParams);
    fetchTrips(from, to, date, trainTypeFilter);
  };

  const handleResetFilters = () => {
    setTrainTypeFilter('');
    setResultTypeFilter('');
    setStatusFilter('');
    setSearchParams({ from, to, ...(date ? { date } : {}) });
    fetchTrips(from, to, date, '');
  };

  const toggleStops = (id) => {
    setExpandedStops((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Distinct operational statuses present in current results
  const availableStatuses = useMemo(() => {
    const set = new Set();
    journeys.forEach((j) => {
      const raw = j.operationalStatus?.state;
      const verified = Boolean(j.operationalStatus?.verified);
      const effective = (raw === 'Running' || raw === 'Delayed') && !verified ? 'Scheduled' : raw;
      if (effective) set.add(effective);
    });
    return Array.from(set);
  }, [journeys]);

  const displayedJourneys = useMemo(() => {
    const filtered = journeys.filter((j) => {
      if (resultTypeFilter) {
        const normalizedTarget = resultTypeFilter.toLowerCase() === 'slow' ? 'normal' : resultTypeFilter.toLowerCase();
        if (j.trainType?.toLowerCase() !== normalizedTarget) return false;
      }
      if (statusFilter) {
        const raw = j.operationalStatus?.state || 'Scheduled';
        const verified = Boolean(j.operationalStatus?.verified);
        const effective = (raw === 'Running' || raw === 'Delayed') && !verified ? 'Scheduled' : raw;
        if (effective !== statusFilter) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'arrivalTime') {
        return (a.arrivalTime || '').localeCompare(b.arrivalTime || '');
      }
      return (a.departureTime || '').localeCompare(b.departureTime || '');
    });
  }, [journeys, resultTypeFilter, statusFilter, sortBy]);

  return (
    <div className="bg-[#F5F7FA] min-h-screen pb-16">
      {/* 2. Page Header */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-bold text-[#059669] tracking-wider uppercase">
              <span className="w-2 h-2 rounded-full bg-[#059669]" />
              <span>TIMETABLE &amp; JOURNEY SEARCH</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#101D2B] tracking-tight">
              Train Routes &amp; Schedules
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Explore Sri Lankan railway journeys, compare schedules, discover intermediate stops and check verified train updates.
            </p>
          </div>

          {/* Compact Active Railway Network Card */}
          <div className="bg-[#F5F7FA] border border-slate-200/90 rounded-2xl px-5 py-4 shrink-0 lg:min-w-[290px]">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Active Railway Lines
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                Network Active
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {['Main Line', 'Coastal Line', 'Northern Line'].map((line) => (
                <span
                  key={line}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101D2B] bg-white border border-slate-200 px-2.5 py-1 rounded-lg"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#059669]" />
                  {line}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* 3. Journey Search Panel */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-[0_12px_36px_-14px_rgba(16,29,43,0.10)] space-y-5">
          <form onSubmit={handleSearch} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              {/* Departure Station */}
              <div className="md:col-span-4">
                <StationSearchSelect
                  id="departure-station"
                  label="Departure Station"
                  value={from}
                  onChange={(val) => { setFrom(val); setErrorNotice(''); }}
                  stations={stations}
                  accentColor="blue"
                />
              </div>

              {/* Swap Button */}
              <div className="md:col-span-1 flex justify-center md:pb-0.5">
                <button
                  type="button"
                  onClick={handleSwapStations}
                  title="Swap departure and destination stations"
                  aria-label="Swap departure and destination stations"
                  className="w-11 h-11 rounded-full bg-[#F5F7FA] hover:bg-blue-50 text-[#101D2B] hover:text-[#2563EB] border border-slate-200 hover:border-[#2563EB]/40 flex items-center justify-center transition-all duration-300 hover:rotate-180 active:scale-95"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Destination Station */}
              <div className="md:col-span-4">
                <StationSearchSelect
                  id="destination-station"
                  label="Destination Station"
                  value={to}
                  onChange={(val) => { setTo(val); setErrorNotice(''); }}
                  stations={stations}
                  accentColor="emerald"
                />
              </div>

              {/* Travel Date */}
              <div className="md:col-span-3">
                <label
                  htmlFor="travel-date"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Travel Date
                </label>
                <div className="relative">
                  <Calendar className="w-4 h-4 text-[#2563EB] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="travel-date"
                    type="date"
                    min={todayStr}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full h-12 pl-9 pr-3 bg-slate-50/80 hover:bg-white border border-slate-200 rounded-xl text-sm font-semibold text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end pt-1">
              {/* Train Type */}
              <div className="sm:col-span-5 md:col-span-4">
                <label
                  htmlFor="train-type"
                  className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                >
                  Train Type
                </label>
                <div className="relative">
                  <Train className="w-4 h-4 text-[#059669] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    id="train-type"
                    value={trainTypeFilter}
                    onChange={(e) => setTrainTypeFilter(e.target.value)}
                    className="w-full h-12 pl-9 pr-3 bg-slate-50/80 hover:bg-white border border-slate-200 rounded-xl text-sm font-semibold text-[#101D2B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669] transition-all cursor-pointer"
                  >
                    <option value="">All Train Types</option>
                    <option value="Express">Express</option>
                    <option value="Intercity">Intercity</option>
                    <option value="Slow">Slow</option>
                  </select>
                </div>
              </div>

              {/* Search Action */}
              <div className="sm:col-span-7 md:col-span-8 flex justify-end">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto sm:min-w-[210px] h-12 inline-flex items-center justify-center gap-2 bg-[#101D2B] hover:bg-[#192D42] active:scale-[0.99] disabled:opacity-60 text-white font-bold text-sm px-6 rounded-xl shadow-sm transition-all"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Search className="w-4 h-4 text-white" />
                  )}
                  <span>{loading ? 'Searching Trains...' : 'Search Trains'}</span>
                </button>
              </div>
            </div>
          </form>

          {/* 4. Search Summary (only shown after search completes successfully) */}
          {!loading && !errorNotice && hasLoaded && (
            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-[#059669] border border-emerald-200/80 font-bold">
                  <Train className="w-3.5 h-3.5" />
                  <span>
                    Showing {displayedJourneys.length} matching{' '}
                    {displayedJourneys.length === 1 ? 'service' : 'services'}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F7FA] text-[#101D2B] border border-slate-200/80 font-semibold">
                  <span>{activeQuery.from}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{activeQuery.to}</span>
                </span>

                {activeQuery.date && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F7FA] text-slate-700 border border-slate-200/80 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{activeQuery.date}</span>
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5F7FA] text-slate-700 border border-slate-200/80 font-medium">
                  <Clock className="w-3.5 h-3.5 text-[#059669]" />
                  <span>{activeQuery.type || 'All Train Types'}</span>
                </span>
              </div>

              {/* Data Freshness Indicator */}
              {searchMeta && (
                <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>
                    Source: <strong className="text-slate-700">{searchMeta.provider || 'local-mongodb'}</strong>
                    {searchMeta.cache?.syncedAt
                      ? ` · Synced ${new Date(searchMeta.cache.syncedAt).toLocaleTimeString()}`
                      : ''}
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Stale Cache Notice */}
        {searchMeta?.cache?.isStale && (
          <div className="p-4 bg-amber-50 text-amber-800 text-xs rounded-xl border border-amber-200 flex items-center gap-2.5">
            <Info className="w-4 h-4 shrink-0" />
            <span>
              External railway data feed is temporarily unavailable. Displaying cached timetable records ({searchMeta.cache.reason}).
            </span>
          </div>
        )}

        {/* 8. API / Validation Error State (No Hardcoded Fallback Trains) */}
        {errorNotice && (
          <div className="p-4 sm:p-5 bg-red-50 text-red-700 text-xs sm:text-sm rounded-2xl border border-red-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="font-medium">{errorNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => fetchTrips(from, to, date, trainTypeFilter)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-red-200 text-red-700 text-xs font-bold hover:bg-red-100 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* 7. Search Results Controls & List */}
        {!errorNotice && (loading || hasLoaded) && (
          <section className="space-y-4">
            {/* Results Header + Sort/Filter Controls */}
            {!loading && hasLoaded && journeys.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#101D2B] tracking-tight">
                    Available Train Journeys
                  </h2>
                  <p className="text-xs text-slate-500">
                    {displayedJourneys.length} of {journeys.length} scheduled services shown · Times in Asia/Colombo
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Sort Control */}
                  <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
                    <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    <select
                      aria-label="Sort results"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="bg-transparent font-semibold text-[#101D2B] focus:outline-none cursor-pointer"
                    >
                      <option value="departureTime">Sort: Departure Time</option>
                      <option value="arrivalTime">Sort: Arrival Time</option>
                    </select>
                  </div>

                  {/* Quick Service Type Filter */}
                  <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
                    <Filter className="w-3.5 h-3.5 text-slate-400" />
                    <select
                      aria-label="Filter by service type"
                      value={resultTypeFilter}
                      onChange={(e) => setResultTypeFilter(e.target.value)}
                      className="bg-transparent font-semibold text-[#101D2B] focus:outline-none cursor-pointer"
                    >
                      <option value="">Service: All</option>
                      <option value="Express">Express</option>
                      <option value="Intercity">Intercity</option>
                      <option value="Slow">Slow</option>
                    </select>
                  </div>

                  {/* Operational Status Filter (only when status data exists) */}
                  {availableStatuses.length > 0 && (
                    <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
                      <select
                        aria-label="Filter by operational status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-transparent font-semibold text-[#101D2B] focus:outline-none cursor-pointer"
                      >
                        <option value="">Status: All</option>
                        {availableStatuses.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Loading Skeletons */}
            {loading && (
              <div className="space-y-4">
                <JourneySkeletonCard />
                <JourneySkeletonCard />
              </div>
            )}

            {/* Empty State */}
            {!loading && hasLoaded && displayedJourneys.length === 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-10 sm:p-12 text-center space-y-3 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-[#F5F7FA] border border-slate-200 flex items-center justify-center mx-auto">
                  <Train className="w-6 h-6 text-slate-400" />
                </div>
                <h3 className="text-base font-extrabold text-[#101D2B]">
                  No trains found for this journey.
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                  Try selecting another date or route, or reset your active service filters.
                </p>
                {(trainTypeFilter || resultTypeFilter || statusFilter) && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#101D2B] text-white text-xs font-bold hover:bg-[#192D42] transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reset Filters</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Journey Result Cards */}
            {!loading && displayedJourneys.length > 0 && (
              <div className="space-y-4">
                {displayedJourneys.map((journey) => {
                  const cardKey = journey._id || `${journey.trainNumber}-${journey.departureTime}`;
                  return (
                    <JourneyResultCard
                      key={cardKey}
                      journey={journey}
                      fromFallback={activeQuery.from}
                      toFallback={activeQuery.to}
                      isExpanded={Boolean(expandedStops[cardKey])}
                      onToggleStops={() => toggleStops(cardKey)}
                    />
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
};

export default RoutesPage;
