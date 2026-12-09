import crypto from 'crypto';

const MIN_PRODUCTION_SECRET_BYTES = 32;

// Process-ephemeral random secrets used ONLY in non-production environments
// when env vars are not provided. Never hardcoded.
let devEphemeralJwtSecret = null;
let devEphemeralQrSecret = null;

const isProduction = () => process.env.NODE_ENV === 'production';

const getByteLength = (value) => Buffer.byteLength(String(value || ''), 'utf8');

export const getJwtSecret = () => {
  const configured = process.env.JWT_SECRET ? process.env.JWT_SECRET.trim() : '';

  if (isProduction()) {
    if (!configured) {
      throw new Error('FATAL: JWT_SECRET environment variable is required in production.');
    }
    if (getByteLength(configured) < MIN_PRODUCTION_SECRET_BYTES) {
      throw new Error(
        `FATAL: JWT_SECRET must be at least ${MIN_PRODUCTION_SECRET_BYTES} bytes in production.`
      );
    }
    return configured;
  }

  if (configured.length > 0) {
    return configured;
  }

  if (!devEphemeralJwtSecret) {
    devEphemeralJwtSecret = crypto.randomBytes(32).toString('hex');
  }
  return devEphemeralJwtSecret;
};

export const getTicketQrSecret = () => {
  const configured = process.env.TICKET_QR_SECRET ? process.env.TICKET_QR_SECRET.trim() : '';

  if (isProduction()) {
    if (!configured) {
      throw new Error('FATAL: TICKET_QR_SECRET environment variable is required in production.');
    }
    if (getByteLength(configured) < MIN_PRODUCTION_SECRET_BYTES) {
      throw new Error(
        `FATAL: TICKET_QR_SECRET must be at least ${MIN_PRODUCTION_SECRET_BYTES} bytes in production.`
      );
    }
    return configured;
  }

  if (configured.length > 0) {
    return configured;
  }

  if (!devEphemeralQrSecret) {
    devEphemeralQrSecret = crypto.randomBytes(32).toString('hex');
  }
  return devEphemeralQrSecret;
};

/**
 * Validates required cryptographic secrets during server startup.
 * Fails fast in production if any required secret is missing or too short.
 */
export const validateSecuritySecrets = () => {
  getJwtSecret();
  getTicketQrSecret();
  return true;
};
