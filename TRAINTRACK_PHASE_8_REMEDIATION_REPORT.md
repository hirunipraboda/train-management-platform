# TrainTrack Sri Lanka – Phase 8 Remediation Report

- **Date:** 2026-12-09
- **Phase:** Phase 8 — Remaining Application Fixes and Optimization
- **Scope:** `AUD-005`, `AUD-015`, `AUD-016`, and `AUD-004` verification

---

## 1. Audit Findings Addressed

| Finding ID | Scope | Phase 8 Status | Summary |
| :--- | :--- | :--- | :--- |
| **AUD-005** | Remaining dependency vulnerabilities | **FIXED (Prod) / IMPROVED (Dev)** | Frontend: `0` vulnerabilities. Backend prod (`--omit=dev`): **`0` vulnerabilities** (down from 2 moderate). Backend all: **`0` critical, `0` high**, 2 moderate dev-only (`minimatch` via `nodemon`). |
| **AUD-015** | Homepage hero video optimization | **PARTIALLY FIXED (Blocked on `ffmpeg`)** | Inspected MP4 metadata (`10.42 MB`, `1280×720`, `10.03s`, `8,721 kbps`, `avc1` + unused `mp4a` audio). Exhaustive check confirmed no `ffmpeg` installation exists on this host; no unrelated software installed. Video playback/fallback guards verified in `HomePage.jsx`. |
| **AUD-016** | Passenger information autofill | **FIXED** | `BookingPage.jsx` now pre-populates `primaryName`, `primaryEmail`, and `primaryPhone` from `useAuth().user` without overwriting manual user edits, while preserving backend ownership enforcement. |
| **AUD-004** | Production payment restrictions verification | **VERIFIED (Fails Closed)** | Verified production mode defaults fail-safe, rejects simulated card payments (`503` without gateway / `400` even with gateway), enforces HMAC-SHA256 webhook verification, and clearly labels demo payments. Added 4 automated verification tests (`phase8Verification.test.js`). Real production checkout remains unavailable until a real gateway is integrated. |

---

## 2. Dependency Remediation (`AUD-005`)

### Packages Inspected & Upgraded (`backend/`)
- **`express` (`4.22.2` → `4.22.3`) & `qs` (`6.15.4` → `6.16.2`, deduped with `body-parser@1.20.9`):** Upgraded via `npm audit fix` (no `--force`). Resolved both production moderate DoS advisories while staying within Express 4.
- **`mongodb-memory-server` (`11.5.0` → `12.0.0`, devDependency):** Upgraded via `npm install --save-dev mongodb-memory-server@^12.0.0 --ignore-scripts`. Compatible with Node `v24.19.0` (requires `>=20.19.0`) and preserves the `MongoMemoryServer.create()` API used in backend tests. Resolved all **3 critical** dev-only advisories by eliminating the nested vulnerable `mongodb@7.5.0` copy in favor of patched `mongodb@^7.9.0`.
- **`nodemon@3.1.14` → `minimatch@10.2.6` (devDependency):** Retained at `nodemon@3.1.14` because `nodemon` currently pins `minimatch` in `^10.x` (patched `minimatch` is `>=11.0.8` or an upstream `nodemon` release); `npm audit fix` without `--force` safely avoided breaking `nodemon`.

### Before-and-After Audit Results

| Scope | Before Phase 8 | After Phase 8 |
| :--- | :--- | :--- |
| `frontend` (`npm audit`) | `0` vulnerabilities | **`0` vulnerabilities** |
| `frontend` (`npm audit --omit=dev`) | `0` vulnerabilities | **`0` vulnerabilities** |
| `backend` (`npm audit --omit=dev`) | `2 moderate` (`qs`, `express`) | **`0` vulnerabilities** |
| `backend` (`npm audit`) | `3 critical, 4 moderate` (`mongodb-memory-server`, `qs`, `express`, `minimatch`, `nodemon`) | **`0 critical, 0 high, 2 moderate`** (dev-only `minimatch`/`nodemon`) |

### Compatibility Risks
- `express@4.22.3` is a patch release within Express 4 with zero breaking middleware changes (verified by backend test suites).
- `mongodb-memory-server@12.0.0` requires Node `>=20.19.0` (verified local Node `v24.19.0`; ensure CI/dev environments run Node `>=20.19.0`).

---

## 3. Hero Video Optimization (`AUD-015`)

### Original Video Inspection (`frontend/public/videos/sri-lanka-railway-hero.mp4`)
- **File size:** `10,930,912` bytes (**10.42 MB**)
- **Resolution / Aspect ratio:** `1280×720` (16:9)
- **Duration:** `10.03 s`
- **Average bitrate:** `8,721 kbps`
- **Codecs:** `avc1` (H.264 video) + unused `mp4a` (AAC audio track)
- **Container notes:** `moov` atom is already positioned before `mdat` (offset `6261`); contains a `993,837`-byte (`~0.95 MB`) `free` padding atom.

### Compression Status & Limitation
- Checked `PATH`, `C:\ffmpeg`, `C:\Program Files`, `C:\Program Files (x86)`, `%LOCALAPPDATA%`, `%USERPROFILE%`, WinGet, Scoop, and Python `shutil.which('ffmpeg')`. **No existing `ffmpeg`, `ffprobe`, or `HandBrakeCLI` binary is installed on this host.**
- Per instructions, no unrelated external software was installed, and the original `10.42 MB` asset was preserved untouched.
- **Recommended transcoding command** (run on a machine with `ffmpeg` to achieve ~`2.5–3.5 MB`, ~66–76% size reduction, stripping the unused audio track):
  ```bash
  ffmpeg -i frontend/public/videos/sri-lanka-railway-hero.mp4 -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart frontend/public/videos/sri-lanka-railway-hero-opt.mp4
  ```

### Video Loading Verification (`frontend/src/pages/HomePage.jsx`)
- Verified `<video>` enforces `muted`, `playsInline`, `autoPlay`, `loop`, `preload="metadata"`, `poster={heroBridgeImg}`, `disablePictureInPicture`, `disableRemotePlayback`, `prefers-reduced-motion`, mobile (`max-width: 767px`) poster fallback, `saveData`/`2g`/`slow-2g` connection fallback, `onError`/autoplay-block fallback, and `visibilitychange` pause/resume.

---

## 4. Booking Autofill Implementation (`AUD-016`)

Updated `frontend/src/pages/BookingPage.jsx`:
- **Profile retrieval:** Consumes `{ user, loading: authLoading, isAuthenticated } = useAuth()` from `AuthContext.jsx` (which validates the passenger JWT against `/api/auth/me` and returns `fullName`, `email`, and `phone`).
- **Fields populated:** `primaryName` (`user.fullName`), `primaryEmail` (`user.email`), and `primaryPhone` (`user.phone`), using actual authenticated account data with zero hardcoded or sample values.
- **Manual editing & state stability:** Tracks per-field manual edits in `editedFieldsRef` and hydrated user identity in `hydratedUserIdRef`. Once a user edits any field, unrelated state changes (schedule switcher, travel date, train class, passenger count) never overwrite their input. Missing profile fields (e.g., blank `phone`) remain blank and editable without errors.
- **Loading & UI feedback:** Displays `"Loading account details..."` while `authLoading` is true and a subtle `"Pre-filled from your account · editable"` indicator once autofilled.
- **Guest / Unauthenticated behavior:** `/booking` and `/booking/:scheduleId` remain wrapped in `<ProtectedRoute>` (existing policy); if rendered unauthenticated, inputs remain blank and editable.
- **Security:** Frontend submits only `passengerDetails` (`name`, `email`, `phone`) and never submits `userId`; `backend/src/controllers/bookingController.js:59` strictly binds booking ownership to `req.user._id`.

---

## 5. Production Payment Restrictions Verification (`AUD-004`)

Verified in `backend/src/config/paymentConfig.js`, `backend/src/controllers/paymentController.js`, `backend/src/services/paymentService.js`, and newly added `backend/tests/phase8Verification.test.js`:
- **Fail-safe default:** When `NODE_ENV=production` and `PAYMENT_MODE` is unset, `getPaymentMode()` defaults to `'production'` (cannot accidentally fall back to `'demo'`). Invalid `PAYMENT_MODE` values throw an error.
- **Production simulation blocked:** `paymentService.processPayment()` rejects simulated card requests in `production` mode with HTTP `503` when no gateway is configured and HTTP `400` even when a gateway is configured (requiring a signed server-to-server webhook).
- **Webhook & ticket integrity:** `verifyWebhookSignature()` validates HMAC-SHA256 using `crypto.timingSafeEqual`; `issueTicketsForBooking()` checks `existingTickets.length > 0` to prevent duplicate ticket issuance; demo transactions and QR payloads are explicitly stamped `isDemo: true`, `paymentMode: 'demo'`, `provider: 'DEMO_SANDBOX'`.
- **Real production checkout status:** **Unavailable** until a genuine payment provider (e.g., PayHere Sri Lanka or Stripe) is integrated and configured.

---

## 6. Files Modified

- **Modified:**
  - `backend/package.json` & `backend/package-lock.json` — Upgraded `express` (`4.22.3`), `qs` (`6.16.2`), and `mongodb-memory-server` (`^12.0.0`).
  - `frontend/src/pages/BookingPage.jsx` — Added authenticated passenger autofill via `useAuth()` with manual-edit preservation and loading/autofilled indicators.
- **Created:**
  - `backend/tests/phase8Verification.test.js` — Automated unit tests verifying `AUD-004` production payment restrictions, invalid mode rejection, webhook HMAC validation, and demo QR verification.
  - `TRAINTRACK_PHASE_8_REMEDIATION_REPORT.md` — This report.

---

## 7. Test Results

| Suite / Check | Exact Command | Result |
| :--- | :--- | :--- |
| Backend Security, Optimization & Phase 8 Tests | `Set-Location backend; node --test tests/securityPhase4.test.js tests/securityPhase5.test.js tests/phase6Optimization.test.js tests/phase8Verification.test.js` | **PASSED — 16/16 tests passed** (`4` suites, `0` failed) |
| Backend Memory-Server Integration Suites (7 files) | `npm test` | **NOT RUN LOCALLY** — Windows Application Control blocks `mongod.exe` binary on this host; run in Linux CI |
| Backend Dependency Audit (Prod / All) | `Set-Location backend; npm audit --omit=dev` / `npm audit` / `npm ls --depth=0` | **Prod: 0 vulns** \| **All: 0 crit, 0 high, 2 mod (dev-only `minimatch`/`nodemon`)** \| `npm ls` exit `0` |
| Frontend Production Build | `Set-Location frontend; npm run build` | **PASSED** (`1799` modules, `5.27s`, `0` errors, `0` warnings; `BookingPage` chunk `16.72 kB`) |
| Frontend Dependency Audit (Prod / All) | `Set-Location frontend; npm audit` / `npm audit --omit=dev` / `npm ls --depth=0` | **0 vulnerabilities** \| `npm ls` exit `0` |
| Interactive Browser Verification | Chrome DevTools | **NOT RUN** — Chrome remote debugging unavailable in this environment |

---

## 8. Remaining Issues
1. **Hero Video Transcoding (`AUD-015`):** Run the `ffmpeg` command above on a host with `ffmpeg` installed to compress `sri-lanka-railway-hero.mp4` from `10.42 MB` to `~2.5–3.5 MB`.
2. **Dev-Only `nodemon`/`minimatch` Moderate Advisory (`AUD-005`):** Await upstream `nodemon` update to `minimatch >=11.0.8` (does not affect production builds).
3. **Real Payment Gateway Integration (`AUD-004`):** Required before accepting live commercial payments (out of scope for Phase 8).
4. **Linux CI Run & Browser Smoke Test:** Execute full `npm test` (including the 7 `mongodb-memory-server` suites) in Linux CI and perform a live browser check of booking autofill and hero video playback.

---

## 9. Phase Completion Decision
**Phase 8 is COMPLETE** for all code, dependency, and verification work executable in this environment (`AUD-005` production `0` vulnerabilities & `0` dev criticals, `AUD-016` fixed, `AUD-004` verified with automated tests, `AUD-015` hero video playback verified with `ffmpeg` host limitation transparently documented).

Stopping here as requested — please review and let me know how you would like to proceed.
