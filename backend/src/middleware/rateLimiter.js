import { sendError } from '../utils/apiResponse.js';

/**
 * In-memory sliding-window rate limiter for authentication and write endpoints.
 * Note: Suitable for single-instance deployments (e.g., single Render web service).
 * For multi-instance horizontal scaling, replace the backing Map with a shared Redis store.
 */
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  maxAttempts = 10,
  message = 'Too many requests. Please try again later.',
  keyByIdentifier = false,
} = {}) => {
  const attempts = new Map();

  const cleanupExpired = (now) => {
    for (const [key, timestamps] of attempts.entries()) {
      const recent = timestamps.filter((ts) => now - ts < windowMs);
      if (recent.length === 0) {
        attempts.delete(key);
      } else {
        attempts.set(key, recent);
      }
    }
  };

  const middleware = (req, res, next) => {
    const now = Date.now();
    if (attempts.size > 1000) {
      cleanupExpired(now);
    }

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const identifier = keyByIdentifier
      ? String(req.body?.username || req.body?.email || '').trim().toLowerCase()
      : '';
    const key = keyByIdentifier ? `${ip}:${identifier}` : ip;

    const history = (attempts.get(key) || []).filter((ts) => now - ts < windowMs);

    res.setHeader('X-RateLimit-Limit', String(maxAttempts));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxAttempts - history.length - 1)));

    if (history.length >= maxAttempts) {
      const oldest = history[0];
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Remaining', '0');
      return sendError(res, message, 429);
    }

    history.push(now);
    attempts.set(key, history);
    return next();
  };

  middleware._reset = () => attempts.clear();
  return middleware;
};

export const passengerLoginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 10,
  keyByIdentifier: true,
  message: 'Too many sign-in attempts. Please wait 15 minutes before trying again.',
});

export const passengerRegisterRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 8,
  message: 'Too many registration attempts from this network. Please try again later.',
});

export const bookingCreateRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 25,
  message: 'Too many booking requests. Please wait a few minutes before trying again.',
});

export const paymentCreateRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 20,
  message: 'Too many payment attempts. Please wait a few minutes before trying again.',
});

export const issueCreateRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 15,
  message: 'Too many issue reports submitted. Please try again later.',
});

export const feedbackCreateRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 20,
  message: 'Too many feedback submissions. Please try again later.',
});
