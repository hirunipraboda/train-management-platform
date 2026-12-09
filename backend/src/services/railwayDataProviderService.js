/**
 * Provider-independent railway data integration layer.
 *
 * Official Sri Lanka Railways (eservices.railway.gov.lk) and RDMNS (rdmns.lk)
 * do not provide public REST/GraphQL APIs. This service supports connecting an
 * authorized external partner API via server-side environment variables:
 *   - RAILWAY_API_BASE_URL
 *   - RAILWAY_API_KEY
 *   - RAILWAY_DATA_SOURCE_NAME (optional label, e.g. "Authorized Partner Feed")
 */

const VALID_OPERATIONAL_STATES = new Set(['Scheduled', 'Running', 'Delayed', 'Cancelled', 'Unknown']);

export const normalizeOperationalStatus = (rawOp = {}) => {
  const verified = Boolean(rawOp.verified);
  let state = rawOp.state || 'Scheduled';
  if (!VALID_OPERATIONAL_STATES.has(state)) {
    state = 'Unknown';
  }
  // Strict rule: Running or Delayed may only be shown when verified operational data is available
  if ((state === 'Running' || state === 'Delayed') && !verified) {
    state = 'Scheduled';
  }

  return {
    state,
    verified,
    source: rawOp.source || (verified ? 'Authorized Railway Feed' : 'Timetable Database'),
    lastUpdated: rawOp.lastUpdated ? new Date(rawOp.lastUpdated).toISOString() : null,
    delayMinutes: Number(rawOp.delayMinutes) || 0,
  };
};

export const normalizeExternalJourney = (raw, sourceName = 'Authorized External Railway API') => {
  const trainNumber = String(raw.trainNumber || raw.trainNo || '').trim();
  const trainName = String(raw.trainName || raw.name || '').trim();
  const rawType = String(raw.trainType || raw.type || 'Normal').trim();
  const trainType = rawType.toLowerCase() === 'slow' ? 'Normal' : rawType;

  const stops = Array.isArray(raw.intermediateStops || raw.stops)
    ? (raw.intermediateStops || raw.stops).map((st, idx) => ({
        stopOrder: Number(st.stopOrder ?? idx + 1),
        stationName: String(st.stationName || st.name || '').trim(),
        stationCode: String(st.stationCode || st.code || '').trim().toUpperCase(),
        arrivalTime: st.arrivalTime || '',
        departureTime: st.departureTime || '',
        dayOffset: Number(st.dayOffset) || 0,
        distanceFromOrigin: Number(st.distanceFromOrigin) || 0,
      }))
    : [];

  return {
    externalTripId: String(raw.externalTripId || raw.id || `${trainNumber}-${raw.journeyDate || ''}`).trim(),
    trainNumber,
    trainName,
    trainType,
    journeyDate: raw.journeyDate || raw.date || null,
    originStationName: String(raw.originStation || raw.from || '').trim(),
    destinationStationName: String(raw.destinationStation || raw.to || '').trim(),
    departureTime: String(raw.departureTime || '').trim(),
    arrivalTime: String(raw.arrivalTime || '').trim(),
    duration: String(raw.duration || '').trim(),
    distance: Number(raw.distance) || 0,
    isOvernight: Boolean(raw.isOvernight),
    operatingDays: Array.isArray(raw.operatingDays) ? raw.operatingDays : ['DAILY'],
    intermediateStops: stops,
    operationalStatus: normalizeOperationalStatus({
      state: raw.operationalStatus?.state || raw.status,
      verified: raw.operationalStatus?.verified,
      source: raw.operationalStatus?.source || sourceName,
      lastUpdated: raw.operationalStatus?.lastUpdated || raw.updatedAt,
      delayMinutes: raw.operationalStatus?.delayMinutes ?? raw.delayMinutes,
    }),
  };
};

export const railwayDataProviderService = {
  isExternalConfigured() {
    return Boolean(process.env.RAILWAY_API_BASE_URL);
  },

  /**
   * Fetch journeys from an authorized external railway API if configured.
   * Accepts an optional fetchImpl for unit testing external failures/timeouts.
   */
  async fetchFromExternalProvider({ from, to, date, type }, fetchImpl = globalThis.fetch) {
    const baseUrl = process.env.RAILWAY_API_BASE_URL;
    if (!baseUrl) {
      return { configured: false, journeys: [], source: 'local-mongodb' };
    }

    const apiKey = process.env.RAILWAY_API_KEY || '';
    const sourceName = process.env.RAILWAY_DATA_SOURCE_NAME || 'Authorized External Railway API';
    const timeoutMs = Number(process.env.RAILWAY_API_TIMEOUT_MS) || 8000;

    const url = new URL('/trips/search', baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
    url.searchParams.set('from', from);
    url.searchParams.set('to', to);
    if (date) url.searchParams.set('date', date);
    if (type) url.searchParams.set('type', type);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers = { Accept: 'application/json' };
      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      const response = await fetchImpl(url.toString(), {
        method: 'GET',
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        const err = new Error(`External railway provider returned HTTP ${response.status}`);
        err.statusCode = 502;
        throw err;
      }

      const payload = await response.json();
      const rawList = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
      const normalized = rawList.map((item) => normalizeExternalJourney(item, sourceName));

      return {
        configured: true,
        source: sourceName,
        fetchedAt: new Date().toISOString(),
        journeys: normalized,
      };
    } finally {
      clearTimeout(timer);
    }
  },
};
