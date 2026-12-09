import { BaseTrackingProvider } from './baseTrackingProvider.js';
import { normalizeTrackingRecord, validateCoordinates } from '../trackingDataNormalizer.js';

export class GpsProvider extends BaseTrackingProvider {
  constructor() {
    super('Authorized GPS Feed');
  }

  isConfigured() {
    return Boolean(process.env.GPS_PROVIDER_URL);
  }

  getCapabilities() {
    return {
      providesGps: true,
      providesStationUpdates: false,
      providesDelays: false,
      recommendedPollingMs: Number(process.env.GPS_POLL_INTERVAL_MS) || 30000,
    };
  }

  async fetchUpdates({ fetchImpl } = {}) {
    if (!this.isConfigured()) return [];

    const url = process.env.GPS_PROVIDER_URL;
    const apiKey = process.env.GPS_PROVIDER_API_KEY || '';
    const headers = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};

    const payload = await this.fetchJsonWithRetry(url, {
      headers,
      timeoutMs: Number(process.env.GPS_PROVIDER_TIMEOUT_MS) || 8000,
      fetchImpl,
    });

    const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
    return rows
      .filter((r) => validateCoordinates(r.latitude, r.longitude) && r.trainNumber)
      .map((r) =>
        normalizeTrackingRecord({
          ...r,
          locationType: 'GPS',
          locationSource: this.name,
          isSimulated: false,
        })
      );
  }
}

export const gpsProvider = new GpsProvider();
