/**
 * Configurable freshness evaluation based on provider update frequency & locationType.
 *
 * States:
 *   - FRESH: Recent provider update
 *   - DELAYED_UPDATE: Update is older than expected
 *   - STALE: Position is too old to treat as current
 *   - UNAVAILABLE: No valid timestamp/position
 */

export const FRESHNESS_STATES = {
  FRESH: 'FRESH',
  DELAYED_UPDATE: 'DELAYED_UPDATE',
  STALE: 'STALE',
  UNAVAILABLE: 'UNAVAILABLE',
};

export const getFreshnessThresholds = (locationType = 'GPS') => {
  if (locationType === 'STATION_REPORTED') {
    return {
      freshMs: Number(process.env.STATION_FRESH_MS) || 10 * 60 * 1000, // 10 min
      delayedMs: Number(process.env.STATION_DELAYED_MS) || 30 * 60 * 1000, // 30 min
    };
  }
  if (locationType === 'SCHEDULED_ESTIMATE') {
    return {
      freshMs: Number(process.env.SCHEDULE_FRESH_MS) || 15 * 60 * 1000,
      delayedMs: Number(process.env.SCHEDULE_DELAYED_MS) || 60 * 60 * 1000,
    };
  }
  return {
    freshMs: Number(process.env.GPS_FRESH_MS) || 2 * 60 * 1000, // 2 min
    delayedMs: Number(process.env.GPS_DELAYED_MS) || 10 * 60 * 1000, // 10 min
  };
};

export const evaluateFreshness = (sourceTimestamp, locationType = 'GPS', nowMs = Date.now()) => {
  if (!sourceTimestamp || locationType === 'UNKNOWN') {
    return {
      freshness: FRESHNESS_STATES.UNAVAILABLE,
      ageSeconds: null,
    };
  }

  const tsMs = new Date(sourceTimestamp).getTime();
  if (Number.isNaN(tsMs)) {
    return {
      freshness: FRESHNESS_STATES.UNAVAILABLE,
      ageSeconds: null,
    };
  }

  const ageMs = Math.max(0, nowMs - tsMs);
  const ageSeconds = Math.round(ageMs / 1000);
  const { freshMs, delayedMs } = getFreshnessThresholds(locationType);

  if (ageMs <= freshMs) {
    return { freshness: FRESHNESS_STATES.FRESH, ageSeconds };
  }
  if (ageMs <= delayedMs) {
    return { freshness: FRESHNESS_STATES.DELAYED_UPDATE, ageSeconds };
  }
  return { freshness: FRESHNESS_STATES.STALE, ageSeconds };
};
