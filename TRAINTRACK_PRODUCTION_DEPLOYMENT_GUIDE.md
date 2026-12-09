# TrainTrack Sri Lanka – Production Deployment Guide

> **Notice:** This document is a production preparation and configuration reference. It does **not** deploy TrainTrack and contains **no real credentials or secrets**. Replace all `<PLACEHOLDER>` values in your hosting dashboards.

---

## 1. System Architecture

| Component | Repository Directory | Hosting Target | Runtime / Output |
| :--- | :--- | :--- | :--- |
| **Frontend (Passenger & Admin SPA)** | `frontend/` | Render Static Site | React 18 + Vite 6 → static `dist/` |
| **Backend (REST API)** | `backend/` | Render Web Service | Node.js 22 LTS + Express 4 (`node src/server.js`) |
| **Database** | Managed external | MongoDB Atlas | MongoDB Replica Set (`mongoose@9.13.3`) |
| **CI Pipeline** | `.github/workflows/ci.yml` | GitHub Actions | Automated tests, build, and `npm audit` on `ubuntu-latest` |

---

## 2. Render Frontend Configuration (Static Site)

Configure a **Render Static Site** connected to the GitHub repository:

- **Root Directory:** `frontend`
- **Build Command:** `npm ci && npm run build`
- **Publish Directory:** `dist`
- **Node.js Version:** `22` (set `NODE_VERSION=22` if Render defaults to an older version)
- **HTTPS:** Automatically provisioned and enforced by Render.

### Required SPA Rewrite Rule (Critical for React Router)
Because TrainTrack uses client-side React Router (`BrowserRouter`), configure the following rule under **Render Static Site → Redirects/Rewrites**:

| Source | Destination | Action |
| :--- | :--- | :--- |
| `/*` | `/index.html` | **Rewrite** (`200`) |

Without this rule, refreshing nested routes (e.g., `/admin/dashboard`, `/my-bookings/:bookingId`, `/routes/:id`) returns `404 Not Found`.

### Frontend Environment Variables
- `VITE_API_URL=https://<your-backend-domain>/api`
- **Security Note:** All `VITE_*` variables are compiled into public browser JavaScript. **Never** place database URIs, JWT secrets, QR secrets, or payment gateway secrets in frontend environment variables.
- Verified zero hardcoded `localhost` / `127.0.0.1` URLs exist in `frontend/src/` (excluding test files).

---

## 3. Render Backend Configuration (Web Service)

Configure a **Render Web Service** connected to the GitHub repository:

- **Root Directory:** `backend`
- **Build Command:** `npm ci --omit=dev` (or `npm ci`)
- **Start Command:** `npm start` (executes `node src/server.js`)
- **Node.js Version:** `22` (`>=20.19.0` required)
- **Health Check Path:** `/api/health/ready`
- **HTTPS:** Terminated by Render reverse proxy; `Strict-Transport-Security` header is automatically enabled when `NODE_ENV=production`.
- **Reverse Proxy (`trust proxy`):** `app.set('trust proxy', 1)` is configured in `backend/src/server.js:20` so `req.ip` accurately reflects the client IP behind Render's single reverse proxy hop without blindly trusting arbitrary forwarded header chains.
- **Graceful Shutdown:** `SIGTERM` and `SIGINT` handlers close the HTTP server and disconnect MongoDB cleanly (`server.js:67-104`).
- **Instance Scaling Note:** Rate limiting (`backend/src/middleware/rateLimiter.js`) uses an in-memory `Map`, which is appropriate for **1 Render instance**. Before scaling horizontally to `>1` instance, migrate rate limiting to a shared Redis store.

---

## 4. MongoDB Atlas Configuration

See [MONGODB_ATLAS_PRODUCTION_CHECKLIST.md](file:///c:/Users/user/SEF-Hackathon-23/MONGODB_ATLAS_PRODUCTION_CHECKLIST.md) for the complete database user, IP allowlist, index, backup, and isolated restore-test checklist.

---

## 5. Complete Environment Variable Inventory

All variables below were verified directly against `process.env.*` in `backend/src/` and `import.meta.env.*` in `frontend/src/`.

### Core Production Variables

| Variable | App | Required | Purpose | Sensitive | Production Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `VITE_API_URL` | Frontend | **Yes** | Backend API base URL (`https://<backend>/api`) | No | Set to deployed HTTPS backend `/api` URL |
| `NODE_ENV` | Backend | **Yes** | Enables production error masking, HSTS, strict CORS, fail-fast DB/secrets, fail-safe payment mode | No | Set to `production` |
| `PORT` | Backend | Auto | HTTP listening port (default `5000`) | No | Injected automatically by Render |
| `MONGODB_URI` | Backend | **Yes** | MongoDB Atlas SRV connection string | **Yes** | Set to production Atlas URI with least-privilege DB user |
| `JWT_SECRET` | Backend | **Yes** | HS256 signing key for passenger & admin JWTs (min 32 bytes in prod) | **Yes** | Generate >=32-byte random secret; never reuse dev values |
| `TICKET_QR_SECRET` | Backend | **Yes** | HMAC-SHA256 signing key for e-ticket QR payloads (min 32 bytes in prod) | **Yes** | Generate distinct >=32-byte random secret |
| `CLIENT_ORIGINS` | Backend | **Yes** | Comma-separated allowed frontend HTTPS origins for CORS (no `*`, no trailing `/`) | No | Set to `https://<your-frontend-domain>` |
| `CLIENT_URL` | Backend | Optional | Single legacy frontend origin (merged into `CLIENT_ORIGINS` allowlist) | No | Set to primary frontend origin or omit if `CLIENT_ORIGINS` is set |
| `PAYMENT_MODE` | Backend | **Yes** | Controls checkout mode: `demo` (intentional academic/demo simulated payment mode) or `production` (blocks demo cards) | No | Set `PAYMENT_MODE=demo` for TrainTrack academic/demo deployment |
| `PAYMENT_GATEWAY_PROVIDER` | Backend | No | Not used in Demo Mode Only deployment | No | Leave unset (no real gateway integrated) |
| `PAYMENT_GATEWAY_WEBHOOK_SECRET` | Backend | No | Not used in Demo Mode Only deployment | **Yes** | Leave unset (no real gateway integrated) |

### Initial Administrator Bootstrap Variables (Backend)

| Variable | App | Required | Purpose | Sensitive | Production Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ADMIN_INITIAL_USERNAME` | Backend | Optional | Initial admin username (only created if no admin exists) | No | Set e.g. `admintrain` |
| `ADMIN_INITIAL_PASSWORD` | Backend | First boot | Initial admin password (hashed with `scrypt`; never overwrites existing admin) | **Yes** | Set strong password for first boot; rotate via Admin Profile after login |
| `ADMIN_INITIAL_EMAIL` | Backend | Optional | Initial admin email address | No | Set admin email |
| `ADMIN_INITIAL_NAME` | Backend | Optional | Initial admin display name | No | Optional |

### Optional Live Tracking & External Railway Feed Variables (Backend)

| Variable | App | Required | Purpose | Sensitive | Production Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ENABLE_TRACKING_SIMULATION` | Backend | No | Dev-only tracking simulator (blocked automatically in `production`) | No | Leave unset / `false` in production |
| `GPS_PROVIDER_URL` / `GPS_PROVIDER_API_KEY` | Backend | No | External live GPS feed URL & key | Key: **Yes** | Configure only if an authorized GPS feed exists |
| `OFFICIAL_RAILWAY_API_URL` / `OFFICIAL_RAILWAY_API_KEY` | Backend | No | Official railway telemetry API | Key: **Yes** | Configure only if authorized |
| `RDMNS_PARTNER_API_URL` / `RDMNS_PARTNER_API_KEY` | Backend | No | Partner tracking feed | Key: **Yes** | Configure only if authorized |
| `RAILWAY_API_BASE_URL` / `RAILWAY_API_KEY` / `RAILWAY_DATA_SOURCE_NAME` | Backend | No | External schedule/trip data provider | Key: **Yes** | Configure only if authorized |
| `*_POLL_INTERVAL_MS` / `*_TIMEOUT_MS` / `*_FRESH_MS` / `*_DELAYED_MS` | Backend | No | Optional polling, timeout, and freshness thresholds | No | Leave at safe code defaults unless tuning |

---

## 6. Safe Local Secret Generation

Generate unique cryptographically strong secrets locally (never commit or paste into documentation):

```bash
# Generate a 48-byte (96-hex-char) secret for JWT_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

# Run a second time to generate a distinct secret for TICKET_QR_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 7. Domain, HTTPS & CORS Configuration

- **HTTPS Only:** Both frontend (`https://<your-frontend-domain>`) and backend (`https://<your-backend-domain>`) must serve exclusively over HTTPS to prevent mixed-content errors and protect Bearer tokens in transit.
- **CORS Allowlist (`backend/src/config/corsConfig.js`):**
  - When `NODE_ENV=production`, `localhost` defaults are disabled automatically, wildcard `*` origins are stripped, and only origins listed in `CLIENT_ORIGINS` (and `CLIENT_URL`) receive `Access-Control-Allow-Origin` with `credentials: true`.
  - Allowed methods: `GET, POST, PUT, PATCH, DELETE, OPTIONS`.
  - Allowed headers: `Content-Type, Authorization, X-Idempotency-Key, X-Payment-Signature`.
- **If Using Custom Domains (Manual Steps):**
  1. Add `CNAME` / `ALIAS` DNS records pointing `<your-domain>` to the Render Static Site and `api.<your-domain>` to the Render Web Service.
  2. Verify Render issues TLS certificates for both domains.
  3. Update `VITE_API_URL=https://api.<your-domain>/api` on the frontend and trigger a fresh static rebuild.
  4. Update `CLIENT_ORIGINS=https://<your-domain>` on the backend.

---

## 8. Health & Readiness Endpoints

| Endpoint | Purpose | Healthy Response | Unhealthy Response |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Process liveness | `200 {"success":true,"status":"alive",...}` | Process unreachable |
| `GET /api/health/ready` | **Render Health Check** (DB readiness) | `200 {"success":true,"status":"ready","database":"connected"}` | `503 {"success":false,"status":"not_ready","database":"disconnected"}` |

Neither endpoint exposes connection strings, hostnames, credentials, or stack traces.

---

## 9. Payment Configuration – Demo Mode Only (`PAYMENT_MODE=demo`)

> **Project Policy:** TrainTrack is an **academic and demonstration railway booking platform** that intentionally retains its simulated payment system (`PAYMENT_MODE=demo`). No real payment gateway (PayHere, Stripe, etc.) is integrated, and no real financial transactions are processed.

- **Required Environment Setting:** Set `PAYMENT_MODE=demo` on the Render Backend Web Service.
- **Explicit Demo Disclosure:** The payment interface prominently displays `"Demo Payment – No Real Money Will Be Charged"`, and every simulated payment record, transaction reference (`DEMO-PAY-*`, `DEMO-TXN-*`), confirmation screen, and e-ticket QR payload is explicitly stamped with `isDemo: true` and `provider: 'DEMO_SANDBOX'`.
- **Preserved Security & Integrity Controls:**
  - Strict authentication (`requireAuth`), booking ownership verification (`hasBookingAccess`), rate limiting, atomic MongoDB transactions, and duplicate-payment / duplicate-ticket idempotency remain fully enforced.
  - If `PAYMENT_MODE` is ever omitted in `NODE_ENV=production`, the backend fails closed (`production` mode) and refuses to represent simulated transactions as real payments.
  - Invalid `PAYMENT_MODE` values throw an explicit configuration error.

---

## 10. Pre-Launch & Post-Launch Verification Checklist

### Backend
- [ ] `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `TICKET_QR_SECRET`, `CLIENT_ORIGINS`, `PAYMENT_MODE` set in Render.
- [ ] Render Health Check Path set to `/api/health/ready` and returning `200`.
- [ ] `X-Powered-By` absent; `X-Content-Type-Options`, `X-Frame-Options`, `Strict-Transport-Security`, `Content-Security-Policy` present.
- [ ] Request from untrusted `Origin` receives no `Access-Control-Allow-Origin` header.
- [ ] Unauthenticated `GET /api/bookings` and `PUT /api/issues/:id/status` return `401`.
- [ ] Render logs show clean startup without printing secrets or `MONGODB_URI`.

### Frontend
- [ ] `VITE_API_URL` points to HTTPS production backend `/api`.
- [ ] `/* → /index.html` rewrite rule configured and tested by refreshing `/routes` and `/admin/login`.
- [ ] Zero mixed-content console errors; Leaflet map loads lazily on `/live-tracking`.

### Database & Monitoring
- [ ] Atlas production user, IP allowlist, indexes, and backup policy verified per `MONGODB_ATLAS_PRODUCTION_CHECKLIST.md`.
- [ ] Monitor Render deployment logs, HTTP `5xx` errors (correlated via `X-Request-Id`), `429` rate-limit spikes, and unexpected restarts. *(Built-in Render logs + Atlas alerts are free/included; external APM like Sentry/Datadog is optional and has tiered pricing.)*

---

## 11. Rollback Considerations
- **Frontend:** Use Render Static Site **Rollback** to re-publish the previous verified build immediately.
- **Backend:** Use Render Web Service **Rollback** to revert to the last known-good commit/image; keep schema changes additive/backward-compatible so rollbacks do not break active queries.
- **Database:** Never run destructive migrations without taking an on-demand Atlas snapshot first.

---

## 12. Known Limitations
1. **Simulated Payments by Design (`PAYMENT_MODE=demo`):** TrainTrack is an academic/demo project and does not process real financial transactions.
2. **In-memory rate limiting** (`AUD-008`) — single backend instance only until Redis is added.
3. **JWT storage in `localStorage`** (`AUD-010`) — future `HttpOnly` cookie migration recommended.
4. **Hero video size (`10.42 MB`)** (`AUD-015`) — transcode with `ffmpeg` (`-an -crf 24 -movflags +faststart`) when `ffmpeg` is available.
5. **First GitHub Actions Linux run pending** — push to GitHub to run all 11 backend suites on `ubuntu-latest`.
