import crypto from 'crypto';

const SAFE_REQUEST_ID_REGEX = /^[a-zA-Z0-9._-]{4,64}$/;

/**
 * Attaches a unique correlation ID to every request & response header (X-Request-Id)
 * so server logs can be traced without exposing internal stack traces to clients.
 */
export const requestIdMiddleware = (req, res, next) => {
  const incoming = req.headers['x-request-id'];
  const requestId =
    typeof incoming === 'string' && SAFE_REQUEST_ID_REGEX.test(incoming.trim())
      ? incoming.trim()
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader('X-Request-Id', requestId);
  return next();
};
