import crypto from 'crypto';
import { getJwtSecret } from '../config/secrets.js';

export const PASSENGER_TOKEN_TTL_SECONDS = 24 * 60 * 60; // 24 hours
export const ADMIN_TOKEN_TTL_SECONDS = 4 * 60 * 60; // 4 hours
const DEFAULT_EXPIRES_IN_SECONDS = PASSENGER_TOKEN_TTL_SECONDS;

const base64UrlEncode = (input) => {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buffer
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
};

const base64UrlDecode = (input) => {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padding = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, 'base64').toString('utf8');
};

export const signAuthToken = (payload, expiresInSeconds = DEFAULT_EXPIRES_IN_SECONDS) => {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'HS256', typ: 'JWT' };
  const body = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedBody = base64UrlEncode(JSON.stringify(body));
  const signingInput = `${encodedHeader}.${encodedBody}`;

  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(signingInput)
    .digest();

  return `${signingInput}.${base64UrlEncode(signature)}`;
};

export const verifyAuthToken = (token) => {
  if (!token || typeof token !== 'string') {
    throw new Error('Missing authentication token');
  }

  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed authentication token');
  }

  const [encodedHeader, encodedBody, encodedSignature] = parts;
  const signingInput = `${encodedHeader}.${encodedBody}`;

  const expectedSignature = base64UrlEncode(
    crypto.createHmac('sha256', getJwtSecret()).update(signingInput).digest()
  );

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const actualBuf = Buffer.from(encodedSignature, 'utf8');
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    throw new Error('Invalid authentication token signature');
  }

  const decoded = JSON.parse(base64UrlDecode(encodedBody));
  const now = Math.floor(Date.now() / 1000);

  if (!decoded.exp || decoded.exp <= now) {
    const err = new Error('Authentication session has expired');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }

  return decoded;
};
