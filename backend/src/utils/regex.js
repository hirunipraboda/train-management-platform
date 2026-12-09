export const MAX_SEARCH_LENGTH = 100;

/**
 * Validates and sanitizes a user-supplied literal search string.
 * Rejects non-string types (e.g. NoSQL operator objects/arrays) and overly long inputs.
 */
export const sanitizeSearchInput = (value, maxLength = MAX_SEARCH_LENGTH) => {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value !== 'string') {
    const err = new Error('Search input must be a plain string.');
    err.statusCode = 400;
    throw err;
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    const err = new Error(`Search query must not exceed ${maxLength} characters.`);
    err.statusCode = 400;
    throw err;
  }
  return trimmed;
};

/**
 * Escapes all RegExp metacharacters so user input is matched strictly as literal text.
 */
export const escapeRegex = (value, maxLength = MAX_SEARCH_LENGTH) => {
  const sanitized = sanitizeSearchInput(value, maxLength);
  if (!sanitized) return '';
  return sanitized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Builds a safe, escaped RegExp for literal MongoDB text matching.
 * Returns null if the input is empty after trimming.
 */
export const buildSafeRegex = (
  value,
  { exact = false, flags = 'i', maxLength = MAX_SEARCH_LENGTH } = {}
) => {
  const escaped = escapeRegex(value, maxLength);
  if (!escaped) return null;
  return new RegExp(exact ? `^${escaped}$` : escaped, flags);
};
