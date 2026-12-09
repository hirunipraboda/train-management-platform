# TrainTrack Sri Lanka – Automated Testing & CI/CD Guide

This guide documents how to run backend and frontend automated tests locally, how the GitHub Actions CI pipeline works, and how to troubleshoot common environment issues.

---

## 1. Prerequisites

- **Node.js:** `>= 20.19.0` (recommended: **Node.js 22 LTS** or **Node.js 24**, matching `.github/workflows/ci.yml` and `mongodb-memory-server@12.0.0`).
- **npm:** Included with Node.js.
- **No production credentials required:** All automated tests run against isolated in-memory databases or mocked API boundaries. Never point tests at production MongoDB Atlas or real payment gateways.

---

## 2. Local Backend Testing

### Installation
```bash
cd backend
npm ci
```

### Environment Setup
All backend tests set `NODE_ENV=test` and safe ephemeral secrets automatically. Optional test-only overrides:
```bash
NODE_ENV=test
JWT_SECRET=local-test-only-jwt-secret-placeholder-32bytes!!
TICKET_QR_SECRET=local-test-only-qr-secret-placeholder-32bytes!!
PAYMENT_MODE=demo
```

### Running Tests
- **Full backend test suite (recommended on Linux / macOS / CI):**
  ```bash
  cd backend
  npm test
  ```
- **Security, optimization, and payment-restriction unit suites (runs on all OSes including restricted Windows hosts):**
  ```bash
  cd backend
  node --test tests/securityPhase4.test.js tests/securityPhase5.test.js tests/phase6Optimization.test.js tests/phase8Verification.test.js
  ```

### Dependency & Security Checks
```bash
cd backend
npm ls --depth=0
npm audit --omit=dev
npm audit
```

---

## 3. Local Frontend Testing

### Installation
```bash
cd frontend
npm ci
```

### Running Tests
- **Single CI-style run (Vitest + React Testing Library + jsdom):**
  ```bash
  cd frontend
  npm test
  ```
- **Interactive watch mode during development:**
  ```bash
  cd frontend
  npm run test:watch
  ```

### Production Build & Dependency Checks
```bash
cd frontend
npm run build
npm ls --depth=0
npm audit --omit=dev
npm audit
```

### Frontend Test Coverage Structure (`frontend/src/test/`)
- `setup.js`: Registers `@testing-library/jest-dom/vitest`, automatic DOM/storage/mock cleanup after every test, and `window.matchMedia` polyfill.
- `authAndRoutes.test.jsx`: Login validation, invalid credentials alert, successful login redirect, `ProtectedRoute` redirect, and passenger/admin separation in `AdminProtectedRoute`.
- `bookingPage.test.jsx`: Authenticated passenger autofill (`AUD-016`), missing phone handling, manual edit preservation across state changes, booking submission without client-forged `userId`, and API error handling.
- `navbar.test.jsx`: Logged-out `Sign In`/`Sign Up` display vs authenticated profile menu & `Sign Out` session cleanup.
- `myBookingsPage.test.jsx`: Empty state, error state, populated bookings list, and server-side pagination (`Previous`/`Next`).

---

## 4. GitHub Actions CI Workflow (`.github/workflows/ci.yml`)

### Triggers
- Every `push` to `main`
- Every `pull_request` targeting `main`

### Permissions & Isolation
- Uses least-privilege `permissions: contents: read`.
- Runs on `ubuntu-latest` with **Node.js 22 LTS** and npm lockfile caching (`npm ci`).
- Does **not** require production secrets and does **not** deploy.

### Jobs
1. **`backend` (`Backend Tests & Security Checks`)**
   - `npm ci` in `backend/`
   - `npm ls --depth=0` (dependency tree consistency)
   - `npm test` (full 11-file backend test suite including `MongoMemoryServer` integration tests on Ubuntu Linux)
   - `npm audit --omit=dev --audit-level=high` (blocking production security gate)
   - `npm audit --audit-level=moderate` (`continue-on-error: true`, informational dev-dependency report)
2. **`frontend` (`Frontend Tests, Build & Security Checks`)**
   - `npm ci` in `frontend/`
   - `npm ls --depth=0`
   - `npm test` (Vitest + React Testing Library suite)
   - `npm run build` (Vite production bundle verification)
   - `npm audit --omit=dev --audit-level=high` (blocking production security gate)
   - `npm audit --audit-level=moderate` (`continue-on-error: true`, informational dev-dependency report)

### Inspecting Failed Workflow Runs
1. Open the **Actions** tab in GitHub and select the failed **TrainTrack CI** run.
2. Expand the failed job (`backend` or `frontend`) and inspect the failing step.
3. Reproduce locally using the exact command shown in the step log before pushing a fix.

---

## 5. Troubleshooting

### Windows Application Control Blocking `mongodb-memory-server`
- **Symptom:** `spawn UNKNOWN` or `An Application Control policy has blocked this file` referencing `mongod-x64-win32-*.exe` in `%USERPROFILE%\.cache\mongodb-binaries\`.
- **Cause:** Windows Smart App Control / WDAC blocks unsigned or freshly downloaded MongoDB binaries executed from user cache folders.
- **Resolution:** Run the 4 non-memory-server security/optimization suites locally on Windows, and execute the full 11-file suite on **Ubuntu Linux** (via GitHub Actions CI or WSL/Linux). Do **not** disable Windows security policies or point tests at production MongoDB Atlas.

### `mongodb-memory-server` Binary Download Slowness in Linux
- First-run downloads the MongoDB Linux binary into `~/.cache/mongodb-binaries`. Subsequent runs reuse the cached binary.

### Missing Test Environment Variables
- Production startup (`server.js`) fails fast if `JWT_SECRET` or `TICKET_QR_SECRET` is missing when `NODE_ENV=production`. Always run tests with `NODE_ENV=test` (handled automatically by the test files and CI workflow).

### Frontend `matchMedia` or `localStorage` Errors
- Ensure `vite.config.js` keeps `test.environment: 'jsdom'` and `test.setupFiles: './src/test/setup.js'`.

---

## 6. Recommended Contribution Workflow

1. Create a feature branch from `main` (`git checkout -b feat/your-change`).
2. Implement changes and add/update unit or component tests.
3. Run local verification:
   - `cd backend && npm test` (or non-MMS suites on restricted Windows)
   - `cd frontend && npm test && npm run build`
4. Push the branch and open a Pull Request targeting `main`.
5. Wait for both **Backend Tests & Security Checks** and **Frontend Tests, Build & Security Checks** in GitHub Actions to pass.
6. Review any failures or audit warnings before merging.
7. Merge only after required checks pass *(note: branch protection rules must be enabled manually in GitHub repository settings under **Settings → Branches**)*.
