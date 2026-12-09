/**
 * Standard API response helper functions
 */

export const sendSuccess = (res, data, statusCode = 200, meta = null) => {
  const payload = {
    success: true,
    data,
  };
  if (meta) {
    payload.meta = meta;
    if (typeof meta.page === 'number' && typeof meta.limit === 'number') {
      payload.pagination = {
        page: meta.page,
        limit: meta.limit,
        total: meta.total ?? 0,
        totalPages: meta.totalPages ?? 1,
      };
    }
  }
  return res.status(statusCode).json(payload);
};

export const sendError = (res, message = 'Internal Server Error', statusCode = 500, errors = null) => {
  const payload = {
    success: false,
    message,
  };
  if (errors) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
};
