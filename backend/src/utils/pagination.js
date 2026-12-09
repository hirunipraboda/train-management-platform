export const DEFAULT_PAGE_LIMIT = 20;
export const MAX_PAGE_LIMIT = 100;

/**
 * Safely parses and clamps pagination query parameters (page, limit).
 * Rejects object/array injection and clamps invalid, negative, or oversized values.
 */
export const parsePagination = (
  query = {},
  { defaultLimit = DEFAULT_PAGE_LIMIT, maxLimit = MAX_PAGE_LIMIT } = {}
) => {
  const rawPage = query?.page;
  const rawLimit = query?.limit;

  const parsedPage =
    typeof rawPage === 'string' || typeof rawPage === 'number'
      ? Number.parseInt(String(rawPage), 10)
      : NaN;
  const parsedLimit =
    typeof rawLimit === 'string' || typeof rawLimit === 'number'
      ? Number.parseInt(String(rawLimit), 10)
      : NaN;

  const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit >= 1
      ? Math.min(maxLimit, parsedLimit)
      : Math.min(maxLimit, defaultLimit);

  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

export const buildPaginationMeta = ({ page, limit, total }) => {
  const safeTotal = Math.max(0, Number(total) || 0);
  const totalPages = Math.max(1, Math.ceil(safeTotal / limit));
  return {
    page,
    limit,
    total: safeTotal,
    totalPages,
  };
};
