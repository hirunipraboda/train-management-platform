import { Station } from '../models/Station.js';
import { TrainTrip } from '../models/TrainTrip.js';
import { Route } from '../models/Route.js';
import { scheduleService } from './scheduleService.js';
import { seatInventoryService } from './seatInventoryService.js';
import {
  railwayDataProviderService,
  normalizeOperationalStatus,
} from './railwayDataProviderService.js';
import { isValidDateString, formatDuration, computeDurationMinutes } from '../utils/timeUtils.js';
import { TRAIN_TYPES } from '../utils/constants.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

const normalizeTrainTypeFilter = (type) => {
  if (!type || !String(type).trim()) return null;
  const cleaned = String(type).trim();
  if (cleaned.toLowerCase() === 'slow') return 'Normal';
  const match = TRAIN_TYPES.find((t) => t.toLowerCase() === cleaned.toLowerCase());
  if (!match) {
    const err = new Error(`Invalid train type '${type}'. Allowed values: Express, Intercity, Slow, Normal.`);
    err.statusCode = 400;
    throw err;
  }
  return match;
};

const deduplicateJourneys = (journeys) => {
  const seen = new Set();
  return journeys.filter((j) => {
    const key = `${j.trainNumber || j.trainId?.trainNumber || ''}::${j.departureTime || ''}::${j.journeyDate || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const tripSearchService = {
  /**
   * Search matching train trips for GET /api/trips/search?from=&to=&date=&type=
   */
  async searchTrips({ from, to, date = null, type = null }, { fetchImpl } = {}) {
    if (!from || !to || !String(from).trim() || !String(to).trim()) {
      const err = new Error('Both departure station (from) and destination station (to) are required.');
      err.statusCode = 400;
      throw err;
    }

    if (String(from).trim().toLowerCase() === String(to).trim().toLowerCase()) {
      const err = new Error('Departure and destination stations cannot be the same.');
      err.statusCode = 400;
      throw err;
    }

    if (date && !isValidDateString(date)) {
      const err = new Error('Travel date must be in YYYY-MM-DD format.');
      err.statusCode = 400;
      throw err;
    }

    const mappedType = normalizeTrainTypeFilter(type);

    // Resolve stations strictly so invalid stations return a clear 404
    const originRx = new RegExp(`^${escapeRegex(String(from).trim())}$`, 'i');
    const destRx = new RegExp(`^${escapeRegex(String(to).trim())}$`, 'i');

    const [originStation, destStation] = await Promise.all([
      Station.findOne({ active: true, $or: [{ name: originRx }, { code: originRx }] }),
      Station.findOne({ active: true, $or: [{ name: destRx }, { code: destRx }] }),
    ]);

    if (!originStation) {
      const err = new Error(`Invalid or unknown departure station: '${from}'.`);
      err.statusCode = 404;
      throw err;
    }
    if (!destStation) {
      const err = new Error(`Invalid or unknown destination station: '${to}'.`);
      err.statusCode = 404;
      throw err;
    }

    // Check external provider if configured
    if (railwayDataProviderService.isExternalConfigured()) {
      try {
        const extResult = await railwayDataProviderService.fetchFromExternalProvider(
          {
            from: originStation.name,
            to: destStation.name,
            date,
            type: mappedType,
          },
          fetchImpl
        );

        const deduped = deduplicateJourneys(extResult.journeys).filter((j) => {
          if (!mappedType) return true;
          return j.trainType?.toLowerCase() === mappedType.toLowerCase();
        });

        return {
          journeys: deduped,
          meta: {
            count: deduped.length,
            from: originStation.name,
            to: destStation.name,
            date: date || null,
            type: mappedType || null,
            provider: extResult.source,
            externalApiConfigured: true,
            cache: {
              isStale: false,
              syncedAt: extResult.fetchedAt,
            },
          },
        };
      } catch (extErr) {
        // External API failed — attempt cached TrainTrip fallback if available
        const cached = await this.getCachedTripsForRoute({
          originStation,
          destStation,
          date,
          trainType: mappedType,
        });

        if (cached.length > 0) {
          return {
            journeys: cached,
            meta: {
              count: cached.length,
              from: originStation.name,
              to: destStation.name,
              date: date || null,
              type: mappedType || null,
              provider: 'cached-mongodb',
              externalApiConfigured: true,
              cache: {
                isStale: true,
                reason: extErr.message,
              },
            },
          };
        }

        const err = new Error(
          `External railway data provider failed (${extErr.message}) and no cached timetable records are available.`
        );
        err.statusCode = 503;
        throw err;
      }
    }

    // Local MongoDB Timetable Provider
    const schedules = await scheduleService.searchSchedules({
      from: originStation.name,
      to: destStation.name,
      date,
      trainType: mappedType,
    });

    // Load TrainTrip records if date is provided to read verified operational status
    const tripIds = schedules.map((s) => s.tripId).filter(Boolean);
    const tripsById = new Map();
    if (tripIds.length > 0) {
      const tripDocs = await TrainTrip.find({ _id: { $in: tripIds } }).lean();
      tripDocs.forEach((t) => tripsById.set(String(t._id), t));
    }

    const mapped = schedules.map((sch) => {
      const tripDoc = sch.tripId ? tripsById.get(String(sch.tripId)) : null;
      const route = sch.routeId || {};
      const train = sch.trainId || {};

      // Strictly separate timetable from verified operational status
      let opStatus;
      if (tripDoc?.operationalStatus?.verified) {
        opStatus = normalizeOperationalStatus({
          state: tripDoc.operationalStatus.state,
          verified: true,
          source: tripDoc.operationalStatus.source,
          lastUpdated: tripDoc.operationalStatus.lastUpdated || tripDoc.updatedAt,
          delayMinutes: tripDoc.delayMinutes || 0,
        });
      } else if (tripDoc?.tripStatus === 'CANCELLED' || sch.status === 'CANCELLED') {
        opStatus = normalizeOperationalStatus({
          state: 'Cancelled',
          verified: true,
          source: 'Timetable Database',
          lastUpdated: tripDoc?.updatedAt || new Date().toISOString(),
          delayMinutes: 0,
        });
      } else {
        opStatus = normalizeOperationalStatus({
          state: 'Scheduled',
          verified: false,
          source: 'Timetable Database',
          lastUpdated: tripDoc?.updatedAt || null,
          delayMinutes: 0,
        });
      }

      const stops = (sch.intermediateStations || []).map((st) => ({
        stopOrder: st.stopOrder,
        stationName: st.name,
        stationCode: st.code,
        arrivalTime: st.arrivalTime,
        departureTime: st.departureTime,
        dayOffset: st.dayOffset || 0,
        distanceFromOrigin: st.distanceFromOrigin || 0,
      }));

      const segDist =
        stops.length >= 2
          ? Math.max(0, (stops[stops.length - 1].distanceFromOrigin || 0) - (stops[0].distanceFromOrigin || 0))
          : route.distance || 0;

      return {
        _id: sch.tripId || sch._id,
        scheduleId: sch._id,
        tripId: sch.tripId || null,
        routeId: route._id || null,
        journeyDate: date || null,
        trainNumber: train.trainNumber || sch.trainNumber,
        trainName: train.trainName || sch.trainName,
        trainType: train.trainType || sch.trainType,
        originStation: {
          _id: originStation._id,
          name: originStation.name,
          code: originStation.code,
        },
        destinationStation: {
          _id: destStation._id,
          name: destStation.name,
          code: destStation.code,
        },
        departureTime: sch.departureTime,
        arrivalTime: sch.arrivalTime,
        duration: sch.duration || route.duration || '0h 0m',
        durationMinutes: sch.durationMinutes ?? null,
        distance: segDist || route.distance || 0,
        isOvernight: Boolean(sch.isOvernight),
        operatingDays: sch.operatingDays || ['DAILY'],
        intermediateStops: stops,
        operationalStatus: opStatus,
        availableClasses: sch.availableClasses || [],
        seatAvailability: sch.seatAvailability || {},
        fares: sch.fares || {},
      };
    });

    const deduped = deduplicateJourneys(mapped);

    return {
      journeys: deduped,
      meta: {
        count: deduped.length,
        from: originStation.name,
        to: destStation.name,
        date: date || null,
        type: mappedType || null,
        provider: 'local-mongodb',
        externalApiConfigured: false,
        externalDataNote:
          'Official Sri Lanka Railways (eservices.railway.gov.lk) and RDMNS (rdmns.lk) do not expose public APIs; serving normalized timetable data from MongoDB.',
        cache: {
          isStale: false,
          syncedAt: new Date().toISOString(),
        },
      },
    };
  },

  /**
   * Retrieve cached TrainTrip records when an external provider fails.
   */
  async getCachedTripsForRoute({ originStation, destStation, date, trainType }) {
    const candidateRoutes = await Route.find({
      active: true,
      $or: [
        { originStation: originStation._id, destinationStation: destStation._id },
        { originStation: originStation._id, 'stops.station': destStation._id },
        { 'stops.station': originStation._id, destinationStation: destStation._id },
        { 'stops.station': { $all: [originStation._id, destStation._id] } },
      ],
    })
      .populate('originStation')
      .populate('destinationStation')
      .populate('stops.station');

    const validRoutes = new Map();
    for (const r of candidateRoutes) {
      const seg = seatInventoryService.resolveSegmentStopOrders(r, originStation._id, destStation._id);
      if (seg) validRoutes.set(String(r._id), { route: r, segment: seg });
    }
    if (validRoutes.size === 0) return [];

    const query = { routeId: { $in: Array.from(validRoutes.keys()) } };
    if (date) query.journeyDate = date;

    const trips = await TrainTrip.find(query).populate('trainId').populate('scheduleId').lean();
    const now = Date.now();

    const cachedList = [];
    for (const t of trips) {
      if (!t.trainId) continue;
      if (trainType && t.trainId.trainType?.toLowerCase() !== trainType.toLowerCase()) continue;

      const entry = validRoutes.get(String(t.routeId));
      if (!entry) continue;
      const { route, segment } = entry;

      const sortedStops = [...(route.stops || [])].sort((a, b) => a.stopOrder - b.stopOrder);
      const stops = sortedStops
        .filter((s) => s.stopOrder >= segment.fromStopOrder && s.stopOrder <= segment.toStopOrder)
        .map((s) => ({
          stopOrder: s.stopOrder,
          stationName: s.station?.name || '',
          stationCode: s.station?.code || '',
          arrivalTime: s.arrivalTime,
          departureTime: s.departureTime,
          dayOffset: s.dayOffset || 0,
          distanceFromOrigin: s.distanceFromOrigin || 0,
        }));

      const depTime = stops[0]?.departureTime || stops[0]?.arrivalTime || t.scheduleId?.departureTime || '';
      const arrTime = stops[stops.length - 1]?.arrivalTime || stops[stops.length - 1]?.departureTime || t.scheduleId?.arrivalTime || '';
      const durMins = computeDurationMinutes(depTime, arrTime);

      const expiresAt = t.syncMetadata?.cacheExpiresAt ? new Date(t.syncMetadata.cacheExpiresAt).getTime() : 0;
      const isExpired = !expiresAt || now > expiresAt;

      cachedList.push({
        _id: t._id,
        scheduleId: t.scheduleId?._id || t.scheduleId,
        tripId: t._id,
        routeId: route._id,
        journeyDate: t.journeyDate,
        trainNumber: t.trainId.trainNumber,
        trainName: t.trainId.trainName,
        trainType: t.trainId.trainType,
        originStation: { _id: originStation._id, name: originStation.name, code: originStation.code },
        destinationStation: { _id: destStation._id, name: destStation.name, code: destStation.code },
        departureTime: depTime,
        arrivalTime: arrTime,
        duration: durMins !== null ? formatDuration(durMins) : route.duration,
        durationMinutes: durMins,
        distance: route.distance || 0,
        isOvernight: stops.some((s) => (s.dayOffset || 0) > 0),
        operatingDays: t.scheduleId?.operatingDays || ['DAILY'],
        intermediateStops: stops,
        operationalStatus: {
          state: isExpired ? 'Unknown' : t.operationalStatus?.state || 'Unknown',
          verified: false,
          source: t.syncMetadata?.provider || 'Cached Timetable',
          lastUpdated: t.syncMetadata?.syncedAt || t.updatedAt || null,
          delayMinutes: 0,
          stale: true,
        },
      });
    }

    return deduplicateJourneys(cachedList);
  },
};
