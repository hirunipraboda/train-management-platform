const VALID_LOCATION_TYPES = new Set([
  'GPS',
  'STATION_REPORTED',
  'SCHEDULED_ESTIMATE',
  'UNKNOWN',
]);

const VALID_OPERATIONAL_STATUSES = new Set([
  'RUNNING',
  'DELAYED',
  'CANCELLED',
  'SCHEDULED',
  'UNKNOWN',
]);

export const validateCoordinates = (lat, lng) => {
  if (lat === null || lat === undefined || lng === null || lng === undefined) {
    return false;
  }
  const nLat = Number(lat);
  const nLng = Number(lng);
  if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return false;
  return nLat >= -90 && nLat <= 90 && nLng >= -180 && nLng <= 180;
};

export const normalizeOperationalStatus = (raw) => {
  if (!raw) return 'UNKNOWN';
  const upper = String(raw).trim().toUpperCase();
  if (upper === 'ON_TIME') return 'RUNNING';
  if (upper === 'STOPPED') return 'DELAYED';
  return VALID_OPERATIONAL_STATUSES.has(upper) ? upper : 'UNKNOWN';
};

export const normalizeLocationType = (rawType, hasCoords) => {
  const upper = rawType ? String(rawType).trim().toUpperCase() : '';
  if (VALID_LOCATION_TYPES.has(upper)) {
    if ((upper === 'GPS' || upper === 'STATION_REPORTED') && !hasCoords) {
      return 'UNKNOWN';
    }
    return upper;
  }
  return hasCoords ? 'GPS' : 'UNKNOWN';
};

/**
 * Normalize a tracking record from any provider or database document.
 * Unavailable optional fields remain null (never fabricated).
 */
export const normalizeTrackingRecord = (raw = {}) => {
  const hasCoords = validateCoordinates(raw.latitude, raw.longitude);
  const locationType = normalizeLocationType(raw.locationType, hasCoords);

  const sourceTs = raw.sourceTimestamp ? new Date(raw.sourceTimestamp) : null;
  const validSourceTs =
    sourceTs && !Number.isNaN(sourceTs.getTime()) ? sourceTs.toISOString() : null;

  const receivedAt = raw.receivedAt ? new Date(raw.receivedAt) : new Date();
  const validReceivedAt =
    !Number.isNaN(receivedAt.getTime()) ? receivedAt.toISOString() : new Date().toISOString();

  return {
    id: raw.id || (raw._id ? String(raw._id) : raw.trainNumber || null),
    trainId: raw.trainId ? String(raw.trainId) : null,
    trainNumber: raw.trainNumber ? String(raw.trainNumber).trim() : null,
    trainName: raw.trainName ? String(raw.trainName).trim() : null,
    routeId: raw.routeId ? String(raw.routeId) : null,
    routeName: raw.routeName ? String(raw.routeName).trim() : null,
    latitude: hasCoords ? Number(raw.latitude) : null,
    longitude: hasCoords ? Number(raw.longitude) : null,
    speed: raw.speed !== null && raw.speed !== undefined && Number.isFinite(Number(raw.speed))
      ? Number(raw.speed)
      : null,
    direction:
      raw.direction !== null && raw.direction !== undefined && Number.isFinite(Number(raw.direction))
        ? Number(raw.direction)
        : null,
    currentStation: raw.currentStation ? String(raw.currentStation).trim() : null,
    nextStation: raw.nextStation ? String(raw.nextStation).trim() : null,
    operationalStatus: normalizeOperationalStatus(raw.operationalStatus || raw.status),
    delayMinutes:
      raw.delayMinutes !== null &&
      raw.delayMinutes !== undefined &&
      Number.isFinite(Number(raw.delayMinutes))
        ? Number(raw.delayMinutes)
        : null,
    locationSource: raw.locationSource || raw.source || null,
    statusSource: raw.statusSource || raw.source || null,
    sourceTimestamp: validSourceTs,
    receivedAt: validReceivedAt,
    gpsAccuracy:
      raw.gpsAccuracy !== null &&
      raw.gpsAccuracy !== undefined &&
      Number.isFinite(Number(raw.gpsAccuracy))
        ? Number(raw.gpsAccuracy)
        : raw.accuracy !== null &&
          raw.accuracy !== undefined &&
          Number.isFinite(Number(raw.accuracy))
        ? Number(raw.accuracy)
        : null,
    locationType,
    isSimulated: Boolean(raw.isSimulated),
  };
};
