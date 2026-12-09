import { useState, useEffect, useRef, useCallback } from 'react';
import { trackingService } from '../services/trackingService';

export const useLiveTracking = ({ pollingInterval = 30000, enabled = true } = {}) => {
  const [trains, setTrains] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [stations, setStations] = useState([]);
  const [statusMeta, setStatusMeta] = useState(null);

  const [selectedTrain, setSelectedTrain] = useState(null);
  const [selectedTrainDetails, setSelectedTrainDetails] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [locationTypeFilter, setLocationTypeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRouteFilter, setSelectedRouteFilter] = useState('');

  const timerRef = useRef(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    if (!enabled) return () => { isMountedRef.current = false; };

    const fetchBaseData = async () => {
      try {
        const [stationsData, routesData, statusData] = await Promise.all([
          trackingService.getStations(),
          trackingService.getTrackingRoutes(),
          trackingService.getTrackingStatus(),
        ]);
        if (isMountedRef.current) {
          setStations(stationsData);
          setRoutes(routesData);
          setStatusMeta(statusData);
        }
      } catch (err) {
        console.warn('Failed to load tracking stations/routes base data:', err);
      }
    };

    fetchBaseData();

    return () => {
      isMountedRef.current = false;
    };
  }, [enabled]);

  const fetchLiveTrains = useCallback(async (isInitial = false) => {
    if (isInitial) setLoading(true);
    try {
      const [data, statusData] = await Promise.all([
        trackingService.getLiveTrains(),
        trackingService.getTrackingStatus().catch(() => null),
      ]);
      if (!isMountedRef.current) return;

      setTrains(data);
      if (statusData) setStatusMeta(statusData);
      setLastUpdated(new Date());
      setError('');

      setSelectedTrain((currentSelected) => {
        if (!currentSelected) return null;
        const updated = data.find(
          (t) => t.id === currentSelected.id || t.trainNumber === currentSelected.trainNumber
        );
        return updated || currentSelected;
      });
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message || 'Unable to connect to live tracking service.');
      }
    } finally {
      if (isMountedRef.current && isInitial) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    fetchLiveTrains(true);

    const effectiveInterval = statusMeta?.recommendedPollingMs || pollingInterval;
    timerRef.current = setInterval(() => {
      fetchLiveTrains(false);
    }, effectiveInterval);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [enabled, fetchLiveTrains, pollingInterval, statusMeta?.recommendedPollingMs]);

  useEffect(() => {
    if (!selectedTrain) {
      setSelectedTrainDetails(null);
      return;
    }

    trackingService
      .getTrainTracking(selectedTrain.id || selectedTrain.trainNumber)
      .then((details) => {
        if (isMountedRef.current) {
          setSelectedTrainDetails(details);
        }
      })
      .catch((err) => console.warn('Could not fetch train details:', err));
  }, [selectedTrain?.id, selectedTrain?.sourceTimestamp]);

  const selectTrain = (train) => {
    setSelectedStation(null);
    setSelectedTrain(train);
  };

  const selectStation = (station) => {
    setSelectedTrain(null);
    setSelectedStation(station);
  };

  const clearSelection = () => {
    setSelectedTrain(null);
    setSelectedTrainDetails(null);
    setSelectedStation(null);
  };

  const filteredTrains = trains.filter((train) => {
    if (statusFilter !== 'ALL' && train.operationalStatus !== statusFilter) {
      return false;
    }
    if (locationTypeFilter !== 'ALL' && train.locationType !== locationTypeFilter) {
      return false;
    }
    if (selectedRouteFilter && train.routeId !== selectedRouteFilter) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchNumber = train.trainNumber?.toLowerCase().includes(q);
      const matchName = train.trainName?.toLowerCase().includes(q);
      const matchRoute = train.routeName?.toLowerCase().includes(q);
      const matchStation =
        train.currentStation?.toLowerCase().includes(q) ||
        train.nextStation?.toLowerCase().includes(q);
      if (!matchNumber && !matchName && !matchRoute && !matchStation) return false;
    }
    return true;
  });

  return {
    trains: filteredTrains,
    allTrains: trains,
    routes,
    stations,
    statusMeta,
    selectedTrain,
    selectedTrainDetails,
    selectedStation,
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
    refresh: () => fetchLiveTrains(false),
  };
};
