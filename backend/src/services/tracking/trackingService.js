import mongoose from 'mongoose';
import { TrainLocation } from '../../models/TrainLocation.js';
import { TrainOperationalUpdate } from '../../models/TrainOperationalUpdate.js';
import { Train } from '../../models/Train.js';
import { Station } from '../../models/Station.js';
import { TRACKING_ROUTES, TRACKING_STATIONS } from '../trackingSimulationService.js';
import {
  normalizeTrackingRecord,
  validateCoordinates,
  normalizeOperationalStatus,
} from './trackingDataNormalizer.js';
import { evaluateFreshness, FRESHNESS_STATES } from './trackingFreshnessService.js';
import { gpsProvider } from './providers/gpsProvider.js';
import { rdmnsProvider } from './providers/rdmnsProvider.js';
import { officialRailwayProvider } from './providers/officialRailwayProvider.js';
import { simulationProvider } from './providers/simulationProvider.js';

const syncState = {
  lastAttemptAt: null,
  lastSuccessAt: null,
  lastErrors: [],
};

const EXTERNAL_PROVIDERS = [gpsProvider, rdmnsProvider, officialRailwayProvider];

const resolveTrainMeta = async (trainNumber) => {
  if (mongoose.connection.readyState !== 1) return null;
  return await Train.findOne({ trainNumber: String(trainNumber).trim() }).lean();
};

const resolveStationCoords = async (stationName) => {
  if (!stationName) return null;
  const cleaned = String(stationName).trim().toLowerCase();
  const ref = TRACKING_STATIONS.find(
    (s) => s.name.toLowerCase() === cleaned || s.code.toLowerCase() === cleaned
  );
  if (ref) return { latitude: ref.latitude, longitude: ref.longitude, name: ref.name };

  if (mongoose.connection.readyState === 1) {
    const escaped = stationName.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const dbStation = await Station.findOne({
      $or: [{ name: new RegExp(`^${escaped}$`, 'i') }, { code: stationName.trim().toUpperCase() }],
    }).lean();
    if (dbStation) {
      return { latitude: dbStation.latitude, longitude: dbStation.longitude, name: dbStation.name };
    }
  }
  return null;
};

export const trackingService = {
  async ingestGpsUpdate(payload = {}) {
    const {
      trainNumber,
      trainName,
      routeId = null,
      latitude,
      longitude,
      speed = null,
      direction = null,
      accuracy = null,
      gpsAccuracy = null,
      source = 'Authorized GPS Feed',
      sourceTimestamp,
      locationType = 'GPS',
      currentStation = null,
      nextStation = null,
    } = payload;

    if (!trainNumber || !String(trainNumber).trim()) {
      const err = new Error('trainNumber is required for GPS ingestion.');
      err.statusCode = 400;
      throw err;
    }

    if (!validateCoordinates(latitude, longitude)) {
      const err = new Error('Valid latitude (-90..90) and longitude (-180..180) are required.');
      err.statusCode = 400;
      throw err;
    }

    const parsedTs = sourceTimestamp ? new Date(sourceTimestamp) : null;
    if (!parsedTs || Number.isNaN(parsedTs.getTime())) {
      const err = new Error('A valid ISO sourceTimestamp is required.');
      err.statusCode = 400;
      throw err;
    }

    const cleanNum = String(trainNumber).trim();
    const trainDoc = await resolveTrainMeta(cleanNum);

    const latest = await TrainLocation.findOne({
      trainNumber: cleanNum,
      isLatest: true,
      isSimulated: false,
    });

    if (latest) {
      const latestMs = new Date(latest.sourceTimestamp).getTime();
      const incomingMs = parsedTs.getTime();

      if (incomingMs < latestMs) {
        const err = new Error(
          `Out-of-order GPS update rejected for train '${cleanNum}': timestamp ${parsedTs.toISOString()} is older than latest ${latest.sourceTimestamp.toISOString()}.`
        );
        err.statusCode = 409;
        throw err;
      }

      if (
        incomingMs === latestMs &&
        Number(latest.latitude) === Number(latitude) &&
        Number(latest.longitude) === Number(longitude)
      ) {
        return { duplicate: true, location: latest };
      }

      await TrainLocation.updateMany(
        { trainNumber: cleanNum, isLatest: true, isSimulated: false },
        { $set: { isLatest: false } }
      );
    }

    const doc = new TrainLocation({
      trainId: trainDoc?._id || null,
      trainNumber: cleanNum,
      trainName: trainName || trainDoc?.trainName || '',
      routeId,
      latitude: Number(latitude),
      longitude: Number(longitude),
      speed: speed !== null && speed !== undefined ? Number(speed) : null,
      direction: direction !== null && direction !== undefined ? Number(direction) : null,
      accuracy:
        gpsAccuracy !== null && gpsAccuracy !== undefined
          ? Number(gpsAccuracy)
          : accuracy !== null && accuracy !== undefined
          ? Number(accuracy)
          : null,
      locationType: locationType === 'STATION_REPORTED' ? 'STATION_REPORTED' : 'GPS',
      source,
      sourceTimestamp: parsedTs,
      receivedAt: new Date(),
      currentStation,
      nextStation,
      isLatest: true,
      isSimulated: false,
    });

    const saved = await doc.save();
    return { duplicate: false, location: saved };
  },

  async ingestOperationalUpdate(payload = {}) {
    const {
      trainNumber,
      trainName,
      routeId = null,
      operationalStatus = 'UNKNOWN',
      delayMinutes = null,
      currentStation = null,
      nextStation = null,
      source = 'Authorized Operational Feed',
      sourceTimestamp,
    } = payload;

    if (!trainNumber || !String(trainNumber).trim()) {
      const err = new Error('trainNumber is required for operational update.');
      err.statusCode = 400;
      throw err;
    }

    const parsedTs = sourceTimestamp ? new Date(sourceTimestamp) : null;
    if (!parsedTs || Number.isNaN(parsedTs.getTime())) {
      const err = new Error('A valid ISO sourceTimestamp is required.');
      err.statusCode = 400;
      throw err;
    }

    const cleanNum = String(trainNumber).trim();
    const normalizedStatus = normalizeOperationalStatus(operationalStatus);
    const trainDoc = await resolveTrainMeta(cleanNum);

    const latest = await TrainOperationalUpdate.findOne({
      trainNumber: cleanNum,
      isLatest: true,
      isSimulated: false,
    });

    if (latest) {
      const latestMs = new Date(latest.sourceTimestamp).getTime();
      const incomingMs = parsedTs.getTime();
      if (incomingMs < latestMs) {
        const err = new Error(
          `Out-of-order operational update rejected for train '${cleanNum}'.`
        );
        err.statusCode = 409;
        throw err;
      }
      if (
        incomingMs === latestMs &&
        latest.operationalStatus === normalizedStatus &&
        latest.currentStation === currentStation
      ) {
        return { duplicate: true, update: latest };
      }

      await TrainOperationalUpdate.updateMany(
        { trainNumber: cleanNum, isLatest: true, isSimulated: false },
        { $set: { isLatest: false } }
      );
    }

    const doc = new TrainOperationalUpdate({
      trainId: trainDoc?._id || null,
      trainNumber: cleanNum,
      trainName: trainName || trainDoc?.trainName || '',
      routeId,
      operationalStatus: normalizedStatus,
      delayMinutes: delayMinutes !== null && delayMinutes !== undefined ? Number(delayMinutes) : null,
      currentStation,
      nextStation,
      source,
      sourceTimestamp: parsedTs,
      receivedAt: new Date(),
      isLatest: true,
      isSimulated: false,
    });

    const saved = await doc.save();

    // If station is known and no newer GPS fix exists, record STATION_REPORTED location
    if (currentStation) {
      const coords = await resolveStationCoords(currentStation);
      if (coords) {
        const existingGps = await TrainLocation.findOne({
          trainNumber: cleanNum,
          isLatest: true,
          isSimulated: false,
        });
        const shouldRecordStationLoc =
          !existingGps ||
          existingGps.locationType !== 'GPS' ||
          new Date(existingGps.sourceTimestamp).getTime() < parsedTs.getTime();

        if (shouldRecordStationLoc) {
          try {
            await this.ingestGpsUpdate({
              trainNumber: cleanNum,
              trainName: trainName || trainDoc?.trainName || '',
              routeId,
              latitude: coords.latitude,
              longitude: coords.longitude,
              locationType: 'STATION_REPORTED',
              source,
              sourceTimestamp: parsedTs.toISOString(),
              currentStation: coords.name,
              nextStation,
            });
          } catch {
            // Ignore duplicate/out-of-order station location
          }
        }
      }
    }

    return { duplicate: false, update: saved };
  },

  async syncFromConfiguredProviders({ fetchImpl } = {}) {
    syncState.lastAttemptAt = new Date().toISOString();
    const errors = [];
    let ingestedCount = 0;

    for (const provider of EXTERNAL_PROVIDERS) {
      if (!provider.isConfigured()) continue;
      try {
        const updates = await provider.fetchUpdates({ fetchImpl });
        for (const item of updates) {
          if (item.latitude !== null && item.longitude !== null && item.sourceTimestamp) {
            try {
              const res = await this.ingestGpsUpdate({
                ...item,
                source: item.locationSource || provider.name,
              });
              if (!res.duplicate) ingestedCount++;
            } catch (e) {
              if (e.statusCode !== 409) throw e;
            }
          }
          if (item.operationalStatus !== 'UNKNOWN' && item.sourceTimestamp) {
            try {
              await this.ingestOperationalUpdate({
                ...item,
                source: item.statusSource || provider.name,
              });
            } catch (e) {
              if (e.statusCode !== 409) throw e;
            }
          }
        }
      } catch (err) {
        errors.push({ provider: provider.name, message: err.message });
      }
    }

    syncState.lastErrors = errors;
    if (errors.length === 0) {
      syncState.lastSuccessAt = new Date().toISOString();
    }

    return {
      ingestedCount,
      errors,
      lastAttemptAt: syncState.lastAttemptAt,
      lastSuccessAt: syncState.lastSuccessAt,
    };
  },

  async getTrackedTrains() {
    // Explicit development-only simulation mode (blocked in production)
    if (simulationProvider.isConfigured()) {
      const simRecords = await simulationProvider.fetchUpdates();
      return simRecords.map((r) => ({
        ...r,
        ...evaluateFreshness(r.sourceTimestamp, r.locationType),
      }));
    }

    if (mongoose.connection.readyState !== 1) {
      return [];
    }

    const [locations, opUpdates] = await Promise.all([
      TrainLocation.find({ isLatest: true, isSimulated: false }).lean(),
      TrainOperationalUpdate.find({ isLatest: true, isSimulated: false }).lean(),
    ]);

    const mergedMap = new Map();

    for (const loc of locations) {
      const norm = normalizeTrackingRecord({
        ...loc,
        id: loc.trainNumber,
        locationSource: loc.source,
      });
      mergedMap.set(loc.trainNumber, norm);
    }

    for (const op of opUpdates) {
      const existing = mergedMap.get(op.trainNumber);
      if (existing) {
        existing.operationalStatus = op.operationalStatus;
        existing.delayMinutes = op.delayMinutes;
        existing.statusSource = op.source;
        if (!existing.currentStation && op.currentStation) existing.currentStation = op.currentStation;
        if (!existing.nextStation && op.nextStation) existing.nextStation = op.nextStation;
      } else {
        mergedMap.set(
          op.trainNumber,
          normalizeTrackingRecord({
            ...op,
            id: op.trainNumber,
            locationType: 'UNKNOWN',
            statusSource: op.source,
            locationSource: null,
          })
        );
      }
    }

    const results = [];
    for (const record of mergedMap.values()) {
      const freshnessInfo = evaluateFreshness(record.sourceTimestamp, record.locationType);
      results.push({
        ...record,
        ...freshnessInfo,
      });
    }

    return results;
  },

  async getTrainTracking(id) {
    const all = await this.getTrackedTrains();
    return (
      all.find(
        (t) =>
          t.id === id ||
          t.trainId === id ||
          t.trainNumber === id
      ) || null
    );
  },

  async getTrainHistory(id, limit = 50) {
    if (mongoose.connection.readyState !== 1) return [];
    const query = mongoose.isValidObjectId(id)
      ? { $or: [{ trainId: id }, { trainNumber: id }], isSimulated: false }
      : { trainNumber: String(id).trim(), isSimulated: false };

    return await TrainLocation.find(query)
      .sort({ sourceTimestamp: -1 })
      .limit(Math.min(200, Number(limit) || 50))
      .lean();
  },

  async getOperationalUpdates(limit = 50) {
    if (mongoose.connection.readyState !== 1) return [];
    return await TrainOperationalUpdate.find({ isSimulated: false })
      .sort({ sourceTimestamp: -1 })
      .limit(Math.min(200, Number(limit) || 50))
      .lean();
  },

  async getTrackingStatus() {
    const trains = await this.getTrackedTrains();
    const configuredProviders = EXTERNAL_PROVIDERS.filter((p) => p.isConfigured()).map((p) => ({
      name: p.name,
      capabilities: p.getCapabilities(),
    }));

    const isSimMode = simulationProvider.isConfigured();
    const freshGpsCount = trains.filter(
      (t) => t.locationType === 'GPS' && t.freshness === FRESHNESS_STATES.FRESH
    ).length;
    const stationReportedCount = trains.filter((t) => t.locationType === 'STATION_REPORTED').length;
    const staleCount = trains.filter((t) => t.freshness === FRESHNESS_STATES.STALE).length;

    let recommendedPollingMs = 30000;
    if (isSimMode) {
      recommendedPollingMs = simulationProvider.getCapabilities().recommendedPollingMs;
    } else if (configuredProviders.length > 0) {
      recommendedPollingMs = Math.min(
        ...configuredProviders.map((p) => p.capabilities.recommendedPollingMs || 30000)
      );
    }

    return {
      mode: isSimMode
        ? 'DEVELOPMENT_SIMULATION'
        : configuredProviders.length > 0 || trains.length > 0
        ? 'REAL_DATA'
        : 'UNCONFIGURED',
      simulationEnabled: isSimMode,
      trackingAvailable: trains.length > 0,
      providerStatus:
        syncState.lastErrors.length > 0
          ? 'DEGRADED'
          : configuredProviders.length > 0 || trains.length > 0
          ? 'CONNECTED'
          : 'NO_AUTHORIZED_PROVIDER',
      configuredProviders: configuredProviders.map((p) => p.name),
      lastSuccessfulSync: syncState.lastSuccessAt,
      lastAttemptAt: syncState.lastAttemptAt,
      syncErrors: syncState.lastErrors,
      freshGpsCount,
      stationReportedCount,
      staleCount,
      totalTrackedTrains: trains.length,
      recommendedPollingMs,
      dataSourceNote:
        configuredProviders.length === 0 && trains.length === 0 && !isSimMode
          ? 'Live GPS tracking is currently unavailable. No authorized GPS or partner feed is configured.'
          : null,
    };
  },

  getTrackingRoutes() {
    return TRACKING_ROUTES;
  },

  async getTrackingStations() {
    if (mongoose.connection.readyState === 1) {
      const dbStations = await Station.find({ active: true }).sort({ name: 1 }).lean();
      if (dbStations.length > 0) {
        return dbStations.map((s) => ({
          id: String(s._id),
          code: s.code,
          name: s.name,
          city: s.city,
          latitude: s.latitude,
          longitude: s.longitude,
          province: s.province,
        }));
      }
    }
    return TRACKING_STATIONS;
  },
};
