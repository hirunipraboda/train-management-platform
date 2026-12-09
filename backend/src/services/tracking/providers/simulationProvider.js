import { BaseTrackingProvider } from './baseTrackingProvider.js';
import { trackingSimulationService } from '../../trackingSimulationService.js';
import { normalizeTrackingRecord } from '../trackingDataNormalizer.js';

/**
 * Development-only simulation provider.
 * Strictly disabled in production (NODE_ENV === 'production').
 */
export class SimulationProvider extends BaseTrackingProvider {
  constructor() {
    super('Development Simulation (Non-Production)');
  }

  isConfigured() {
    if (process.env.NODE_ENV === 'production') {
      return false;
    }
    return process.env.ENABLE_TRACKING_SIMULATION === 'true';
  }

  getCapabilities() {
    return {
      providesGps: false,
      providesStationUpdates: false,
      providesDelays: false,
      recommendedPollingMs: 15000,
    };
  }

  async fetchUpdates() {
    if (process.env.NODE_ENV === 'production') {
      const err = new Error('Simulation tracking is strictly disabled in production.');
      err.statusCode = 403;
      throw err;
    }
    if (!this.isConfigured()) return [];

    const simulated = trackingSimulationService.getTrackedTrains();
    return simulated.map((t) =>
      normalizeTrackingRecord({
        id: t.id,
        trainNumber: t.trainNumber,
        trainName: t.trainName,
        routeId: t.routeId,
        routeName: t.routeName,
        latitude: t.currentLocation?.lat,
        longitude: t.currentLocation?.lng,
        speed: t.speedKmh,
        direction: t.heading,
        currentStation: t.currentStation,
        nextStation: t.nextStation,
        operationalStatus: t.status,
        delayMinutes: t.delayMinutes,
        locationSource: this.name,
        statusSource: this.name,
        sourceTimestamp: t.lastUpdated,
        locationType: 'SCHEDULED_ESTIMATE',
        isSimulated: true,
      })
    );
  }
}

export const simulationProvider = new SimulationProvider();
