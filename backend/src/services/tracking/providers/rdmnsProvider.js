import { BaseTrackingProvider } from './baseTrackingProvider.js';
import { normalizeTrackingRecord } from '../trackingDataNormalizer.js';

/**
 * Authorized RDMNS Partner Provider.
 * RDMNS (https://www.rdmns.lk/) does not expose a public developer API;
 * this adapter remains inactive unless RDMNS_PARTNER_API_URL and RDMNS_PARTNER_API_KEY are configured.
 */
export class RdmnsProvider extends BaseTrackingProvider {
  constructor() {
    super('RDMNS Partner Feed');
  }

  isConfigured() {
    return Boolean(process.env.RDMNS_PARTNER_API_URL && process.env.RDMNS_PARTNER_API_KEY);
  }

  getCapabilities() {
    return {
      providesGps: false,
      providesStationUpdates: true,
      providesDelays: true,
      recommendedPollingMs: Number(process.env.RDMNS_POLL_INTERVAL_MS) || 60000,
    };
  }

  async fetchUpdates({ fetchImpl } = {}) {
    if (!this.isConfigured()) return [];

    const payload = await this.fetchJsonWithRetry(process.env.RDMNS_PARTNER_API_URL, {
      headers: { Authorization: `Bearer ${process.env.RDMNS_PARTNER_API_KEY}` },
      timeoutMs: Number(process.env.RDMNS_TIMEOUT_MS) || 8000,
      fetchImpl,
    });

    const rows = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
    return rows.map((r) =>
      normalizeTrackingRecord({
        ...r,
        locationType: r.latitude != null && r.longitude != null ? 'STATION_REPORTED' : 'UNKNOWN',
        locationSource: this.name,
        statusSource: this.name,
        isSimulated: false,
      })
    );
  }
}

export const rdmnsProvider = new RdmnsProvider();
