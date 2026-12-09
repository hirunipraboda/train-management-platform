import { sendError } from '../utils/apiResponse.js';

const isProduction = () => process.env.NODE_ENV === 'production';

const isDatabaseDriverError = (err) => {
  const name = String(err?.name || '');
  return (
    name.startsWith('Mongo') ||
    name === 'MongooseError' ||
    name === 'MongooseServerSelectionError' ||
    name === 'StrictPopulateError'
  );
};

export const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    requestId: req.requestId || undefined,
  });
};

export const errorHandler = (err, req, res, next) => {
  const prod = isProduction();
  const requestId = req.requestId || undefined;

  // Never log Authorization headers, passwords, JWTs, or secrets
  const safeLog = {
    requestId,
    method: req.method,
    path: req.originalUrl,
    name: err?.name || 'Error',
    code: err?.code,
    statusCode: err?.statusCode || err?.status || 500,
    message: err?.message || 'Internal Server Error',
  };

  if (prod) {
    console.error('[ServerError]', JSON.stringify(safeLog));
  } else {
    console.error('[ServerError]', safeLog, err?.stack || '');
  }

  // Oversized request payload
  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({
      success: false,
      message: 'Request payload is too large. Maximum allowed size is 100kb.',
      requestId,
    });
  }

  // Malformed JSON payload
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
      requestId,
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: messages.join(', ') || 'Validation error',
      errors: messages,
      requestId,
    });
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(', ');
    const message = prod
      ? 'A record with this unique value already exists.'
      : `Duplicate field value entered: ${field}`;
    return res.status(409).json({
      success: false,
      message,
      requestId,
    });
  }

  // Mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    const message = prod
      ? 'Invalid resource identifier.'
      : `Resource not found with invalid id: ${err.value}`;
    return res.status(400).json({
      success: false,
      message,
      requestId,
    });
  }

  const rawStatus = err.statusCode || err.status || 500;
  const statusCode = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;

  // In production, mask unexpected 5xx errors and raw database driver errors
  if (prod && (statusCode >= 500 || isDatabaseDriverError(err))) {
    return res.status(statusCode >= 500 ? statusCode : 500).json({
      success: false,
      message: 'An unexpected internal error occurred. Please try again later.',
      requestId,
    });
  }

  const message = err.message || 'Internal Server Error';
  return res.status(statusCode).json({
    success: false,
    message,
    requestId,
  });
};

export { sendError };
