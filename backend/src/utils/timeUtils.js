import { WEEKDAYS } from './constants.js';

const COLOMBO_OFFSET_MS = 5.5 * 60 * 60 * 1000; // UTC+05:30

/**
 * Validate and parse "HH:mm" string into minutes since midnight.
 */
export const parseHHmm = (timeStr) => {
  if (typeof timeStr !== 'string') return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(timeStr.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
};

/**
 * Validate "YYYY-MM-DD" date string.
 */
export const isValidDateString = (dateStr) => {
  if (typeof dateStr !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return false;
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
};

/**
 * Return current date string (YYYY-MM-DD) in Asia/Colombo timezone.
 */
export const getColomboTodayStr = (now = new Date()) => {
  const colombo = new Date(now.getTime() + COLOMBO_OFFSET_MS);
  const y = colombo.getUTCFullYear();
  const m = String(colombo.getUTCMonth() + 1).padStart(2, '0');
  const d = String(colombo.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

/**
 * Return weekday code ('SUN'..'SAT') for a YYYY-MM-DD date in Asia/Colombo.
 */
export const getColomboWeekday = (dateStr) => {
  if (!isValidDateString(dateStr)) return null;
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAYS[dt.getUTCDay()];
};

/**
 * Convert YYYY-MM-DD + "HH:mm" + dayOffset in Asia/Colombo to a UTC Date instance.
 */
export const combineColomboDateTime = (dateStr, hhmm, dayOffset = 0) => {
  if (!isValidDateString(dateStr)) return null;
  const mins = parseHHmm(hhmm);
  if (mins === null) return null;
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  // Local Colombo midnight in UTC, plus hours/minutes and dayOffset
  const utcMs = Date.UTC(y, m - 1, d + dayOffset, hours, minutes, 0, 0) - COLOMBO_OFFSET_MS;
  return new Date(utcMs);
};

/**
 * Compute journey duration in minutes, supporting overnight arrivals.
 * If arrDayOffset is null/undefined and arr < dep, treats arrival as next day (+1).
 */
export const computeDurationMinutes = (depHHmm, arrHHmm, depDayOffset = 0, arrDayOffset = null) => {
  const depMins = parseHHmm(depHHmm);
  const arrMins = parseHHmm(arrHHmm);
  if (depMins === null || arrMins === null) return null;

  let effectiveArrDayOffset = arrDayOffset;
  if (effectiveArrDayOffset === null || effectiveArrDayOffset === undefined) {
    effectiveArrDayOffset = arrMins < depMins ? depDayOffset + 1 : depDayOffset;
  }

  return (effectiveArrDayOffset - depDayOffset) * 1440 + (arrMins - depMins);
};

/**
 * Format duration minutes as "Xh Ym" (e.g. "2h 55m").
 */
export const formatDuration = (totalMinutes) => {
  if (typeof totalMinutes !== 'number' || Number.isNaN(totalMinutes) || totalMinutes < 0) {
    return '0h 0m';
  }
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hrs}h ${mins}m`;
};

/**
 * Format a UTC Date into YYYY-MM-DD and HH:mm in Asia/Colombo.
 */
export const formatColomboDateTime = (date) => {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return null;
  const colombo = new Date(date.getTime() + COLOMBO_OFFSET_MS);
  const y = colombo.getUTCFullYear();
  const m = String(colombo.getUTCMonth() + 1).padStart(2, '0');
  const d = String(colombo.getUTCDate()).padStart(2, '0');
  const hh = String(colombo.getUTCHours()).padStart(2, '0');
  const mm = String(colombo.getUTCMinutes()).padStart(2, '0');
  return {
    date: `${y}-${m}-${d}`,
    time: `${hh}:${mm}`,
    isoColombo: `${y}-${m}-${d}T${hh}:${mm}:00+05:30`,
  };
};
