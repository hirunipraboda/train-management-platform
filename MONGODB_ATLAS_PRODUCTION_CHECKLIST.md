# TrainTrack Sri Lanka – MongoDB Atlas Production Security, Backup & Recovery Checklist

> **Important:** Settings in MongoDB Atlas require direct access to the Atlas console and **cannot be verified from this local repository**. Every item below must be manually confirmed by the operator before production launch.

---

## 1. Cluster Tier & Transaction Support

TrainTrack's booking, seat locking, cancellation, and payment flows rely on multi-document ACID transactions (`backend/src/utils/transactionHelper.js`). In production (`NODE_ENV=production`), TrainTrack **refuses** to silently fall back to non-transactional execution and returns HTTP `503` if transactions are unsupported.

- [ ] **Replica Set Enabled:** Confirm the production cluster is a MongoDB Atlas Replica Set (all Atlas M0, M2/M5/Flex, and M10+ clusters run as replica sets; never point production at a standalone `mongod` node).
- [ ] **Production & Staging Separation:** Confirm staging/development uses a separate database or cluster from production (`traintrack_db` vs `traintrack_staging`).
- [ ] **TLS Enforcement:** Confirm `mongodb+srv://` connection string is used (Atlas enforces TLS 1.2+ by default).
- [ ] **Application Pool & Timeouts (Verified in `backend/src/config/db.js`):**
  - `serverSelectionTimeoutMS: 5000`
  - `connectTimeoutMS: 10000`
  - `socketTimeoutMS: 45000`
  - `maxPoolSize: 20`, `minPoolSize: 2`
  - `retryWrites: true`

---

## 2. Production Database User (Least Privilege)

- [ ] **Dedicated Application User:** Create a dedicated SCRAM-SHA-256 database user solely for the Render backend (e.g., `traintrack_prod_app`).
- [ ] **Least-Privilege Role:** Grant `readWrite` scoped **only** to the production database (e.g., `traintrack_db`). Do **not** grant `atlasAdmin`, `readWriteAnyDatabase`, or `dbAdminAnyDatabase`.
- [ ] **Strong Unique Credentials:** Generate a high-entropy random password (>= 24 characters), URL-encode special characters in `MONGODB_URI`, and store it only in Render's secret environment variables.
- [ ] **Separate Credentials per Environment:** Never share production database credentials with local development, CI, or staging.

---

## 3. Network Access Allowlist

- [ ] **Evaluate Render Static Outbound IPs:**
  - On Render paid plans supporting Static Outbound IP addresses, retrieve the exact outbound IP list from the Render Web Service dashboard and add **only** those IPs to MongoDB Atlas **Network Access → IP Access List**.
  - On Render Free/Starter tiers where static outbound IPs are unavailable, document the temporary use of restricted CIDR/allowlist rules as a known risk, enforce strong SCRAM credentials + TLS + least-privilege DB roles, and plan migration to static egress IPs or AWS PrivateLink (Atlas M10+) before handling sensitive commercial traffic.
- [ ] **Remove Temporary Developer IPs:** Remove personal laptop IPs from the production Atlas allowlist before launch.

---

## 4. Production Index Verification

The following indexes are defined in Mongoose schemas (`Booking.js`, `Feedback.js`, `TransportIssue.js`) and verified by `backend/tests/phase6Optimization.test.js`:

- **`bookings`:** `{ tripId: 1, bookingStatus: 1 }`, `{ user: 1, createdAt: -1 }`, `{ 'passengerDetails.email': 1, createdAt: -1 }`, `{ travelDate: 1, bookingStatus: 1 }`, `{ createdAt: -1 }`, `{ travelDate: 1, schedule: 1 }`, plus unique `bookingReference`.
- **`feedbacks`:** `{ trainId: 1, createdAt: -1 }`, `{ rating: 1, createdAt: -1 }`, `{ createdAt: -1 }`.
- **`transportissues`:** `{ status: 1, severity: 1, createdAt: -1 }`, `{ issueType: 1, createdAt: -1 }`, `{ createdAt: -1 }`, plus unique `reportId`.

Manual verification steps after first production startup:
- [ ] Open **Atlas → Browse Collections → Indexes** for `bookings`, `feedbacks`, `transportissues`, `users`, `stations`, `trains`, `fares`.
- [ ] Confirm all schema indexes are built with zero unexpected duplicate indexes.
- [ ] Run `.explain('executionStats')` on a passenger booking history query (`{ user: <id> }`) and confirm `IXSCAN` (not `COLLSCAN`).

---

## 5. Automated Backups, Retention & Tier Capabilities

Backup features depend directly on the selected MongoDB Atlas cluster tier:

| Atlas Tier | Automated Cloud Backups | Point-in-Time Recovery (Continuous) | Notes |
| :--- | :--- | :--- | :--- |
| **M0 (Free)** | Not included | Not included | Manual `mongodump` / scheduled exports required; **not recommended for real production**. |
| **Flex / Shared** | Daily snapshots (limited retention) | Not included | Suitable for low-risk prototypes/demos only. |
| **M10+ (Dedicated)** | Configurable Cloud Backup snapshots (hourly/daily/weekly/monthly) | Supported (Oplog-based PITR) | **Recommended for production.** |

### Manual Backup Checklist
- [ ] **Verify Atlas Tier:** Confirm whether the cluster is M0, Flex, or M10+.
- [ ] **Automated Backup Policy (M10+):** Enable Cloud Backup with at least daily snapshots (recommended: every 6–12 hours) and >= 7–30 day retention.
- [ ] **Point-in-Time Recovery (PITR, M10+):** Enable continuous backup / oplog restore window (e.g., 24–72 hours) if tier supports it.
- [ ] **Backup Access Permissions:** Restrict Atlas Organization/Project Backup Admin roles to authorized maintainers with MFA enabled.
- [ ] **Backup Monitoring & Alerts:** Configure Atlas Alerts for `Backup snapshot failed`, `Cluster primary unreachable`, and `Disk utilization > 80%`.
- [ ] **Define Recovery Targets:**
  - **RPO (Recovery Point Objective):** `<= 15 minutes` (with M10+ PITR) or `<= 24 hours` (daily snapshots).
  - **RTO (Recovery Time Objective):** `<= 1 hour` for snapshot restore + Render backend reconnect.

---

## 6. Safe Restore-Test Procedure (Isolated Test Database Only)

> **NEVER restore a backup over the live production cluster or database during a drill.**

1. Provision a separate temporary Atlas cluster or isolated staging database (e.g., `traintrack_restore_drill`).
2. In **Atlas → Backup → Snapshots**, select the latest completed production snapshot and choose **Restore → Restore to another cluster** targeting the isolated drill cluster (or download snapshot / use `mongorestore --uri="<DRILL_URI>" --gzip` if using M0 manual dumps).
3. Point a **local** read-only inspection script (never the production backend) at the drill database and verify:
   - Document counts across `users`, `trains`, `stations`, `routes`, `schedules`, `bookings`, `tickets`, `payments`.
   - Presence of unique indexes and compound indexes.
4. Record the elapsed restore duration (measured RTO) and snapshot timestamp (measured RPO).
5. Terminate/delete the temporary drill cluster after verification so no stale copy of data remains.
