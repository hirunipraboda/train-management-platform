import { BaseTrackingProvider } from './baseTrackingProvider.js';
import { normalizeTrackingRecord } from '../trackingDataNormalizer.js';

/**
 * Authorized Sri Lanka Railways / ICTA Operational Provider.
 * Official portals (railway.gov.lk / eservices.railway.gov.lk) do not provide a public GPS API;
 * this adapter activates only when OFFICIAL_RAILWAY_API_URL and OFFICIAL_RAILWAY_API_KEY are configured.
 */
export class OfficialRailwayProvider extends BaseTrackingProvider {
  constructor() {
    super('Official Railway Operational Feed');
  }

  isConfigured() {
    return Boolean(process.env.OFFICIAL_RAILWAY_API_URL && process.env.OFFICIAL_RAILWAY_API_KEY);
  }

  getCapabilities() {
    return {
      providesGps: false,
      providesStationUpdates: true,
      providesDelays: true,
      recommendedPollingMs: Number(process.env.OFFICIAL_RAILWAY_POLL_INTERVAL_MS) || 60000,
    };
  }

  async fetchUpdates({ fetchImpl } = {}) {
    if (!this.isConfigured()) return [];

    const payload = await this.fetchJsonWithRetry(process.env.OFFICIAL_RAILWAY_API_URL, {
      headers: { Authorization: `Bearer ${process.env.OFFICIAL_RAILWAY_API_KEY}` },
      timeoutMs: Number(process.env.OFFICIAL_RAILWAY_TIMEOUT_MS) || 8000,
      fetchImpl,
    });

    const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
    return rows.map((r) =>
      normalizeTrackingRecord({
        ...r,
        locationType: r.locationType || (r.currentStation ? 'STATION_REPORTED' : 'SCHEDULED_ESTIMATE'),
        locationSource: this.name,
        statusSource: this.name,
        isSimulated: false,
      })
    );
  }
}

export const officialRailwayProvider = new OfficialRailwayProvider();
