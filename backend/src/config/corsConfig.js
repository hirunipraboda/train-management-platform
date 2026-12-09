const DEV_DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
];

const normalizeOrigin = (value) => String(value || '').trim().replace(/\/+$/, '');

export const getAllowedOrigins = () => {
  const isProd = process.env.NODE_ENV === 'production';
  const configured = new Set();

  const rawList = [
    ...(process.env.CLIENT_ORIGINS ? process.env.CLIENT_ORIGINS.split(',') : []),
    ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL] : []),
  ];

  for (const item of rawList) {
    const normalized = normalizeOrigin(item);
    // Never allow wildcard origin when credentials are enabled
    if (normalized && normalized !== '*') {
      configured.add(normalized);
    }
  }

  if (!isProd) {
    for (const devOrigin of DEV_DEFAULT_ORIGINS) {
      configured.add(devOrigin);
    }
  }

  return Array.from(configured);
};

export const isOriginAllowed = (origin) => {
  if (!origin) return true; // Non-browser / server-to-server / health checks
  const normalized = normalizeOrigin(origin);
  if (!normalized || normalized === '*') return false;
  return getAllowedOrigins().includes(normalized);
};

export const createCorsOptions = () => ({
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key', 'X-Payment-Signature'],
  maxAge: 600,
});
