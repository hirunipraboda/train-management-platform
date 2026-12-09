# TrainTrack Sri Lanka - Backend API

Modular Node.js and Express RESTful API service for the TrainTrack Sri Lanka railway web application.

## Tech Stack
- **Node.js**: JavaScript runtime environment
- **Express.js**: Web application framework
- **MongoDB & Mongoose**: Object Data Modeling (ODM) library
- **dotenv**: Environment variable management
- **cors**: Cross-Origin Resource Sharing middleware
- **nodemon**: Development auto-reloading

## Architecture
```text
backend/
├── src/
│   ├── config/          # Database configuration (db.js)
│   ├── controllers/     # HTTP request handlers for 4 functional components
│   ├── middleware/      # Error handling and validation middlewares
│   ├── models/          # Mongoose schemas (Train, Station, Route, Schedule, Fare, TransportIssue, Feedback)
│   ├── routes/          # Express route definitions
│   ├── seed/            # Seed data and database seeder script
│   ├── services/        # Business logic and database operations
│   ├── utils/           # Response helpers, constants, and validators
│   └── server.js        # Server entry point
├── .env.example
├── package.json
└── README.md
```

## Setup & Installation

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Configure your `MONGODB_URI` with your MongoDB Atlas connection string.

4. Seed the database with realistic Sri Lankan railway demo data:
   ```bash
   npm run seed
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```
   Or production:
   ```bash
   npm start
   ```

## API Endpoints

### Health Check
- `GET /api/health` - Verify API server status

### Component 1: Route & Schedule Management
- `GET /api/stations` - Get all active stations
- `GET /api/stations/:id` - Get station details
- `GET /api/trains` - Get all trains
- `GET /api/trains/:id` - Get train details
- `GET /api/routes` - Get all routes
- `GET /api/routes/:id` - Get route details and stop timeline
- `GET /api/schedules` - Get all train schedules
- `GET /api/schedules/search?from=Colombo%20Fort&to=Kandy&date=2026-09-04` - Search schedules by stations and date

### Component 2: Fare Calculator & Trip Cost
- `GET /api/fares` - Get fare table
- `POST /api/fares/calculate` - Calculate trip cost for passengers, class, and stations

### Component 3: Transport Issue Reporting
- `GET /api/issues` - Get all reported issues (optional query: `?status=...&issueType=...`)
- `GET /api/issues/:id` - Get issue details by ID or reportId
- `POST /api/issues` - Report a railway issue
- `PUT /api/issues/:id/status` - Update issue lifecycle status (`UNDER_REVIEW` -> `IN_PROGRESS` -> `RESOLVED`)

### Component 4: Passenger Feedback & Rating
- `GET /api/feedback` - Get all feedback
- `POST /api/feedback` - Submit train review and rating
- `GET /api/feedback/train/:trainId` - Get feedback for a specific train
- `GET /api/feedback/summary/:trainId` - Get calculated rating summary and category averages

---

## Production Database Reliability, Backup & Recovery Checklist

### Implemented in Application Code
- **Fail-fast startup (`src/config/db.js`, `src/server.js`):** Refuses to start in `NODE_ENV=production` if `MONGODB_URI` is missing or unreachable.
- **Health & readiness probes:**
  - `GET /api/health` — Liveness probe (`200` when Express is running).
  - `GET /api/health/ready` — Readiness probe (`200` when MongoDB is connected, `503` when disconnected).
- **Connection pooling & timeouts:** `maxPoolSize: 20`, `minPoolSize: 2`, `serverSelectionTimeoutMS: 5000`, `connectTimeoutMS: 10000`, `socketTimeoutMS: 45000`, `retryWrites: true`.
- **Transaction safety (`src/utils/transactionHelper.js`):** Booking creation, seat locking, payment confirmation, ticket issuance, and cancellations execute inside MongoDB transactions and fail safely (`503`) in production if the target MongoDB cluster does not support replica-set transactions.
- **Graceful shutdown:** Handles `SIGTERM` and `SIGINT` by closing the HTTP server and disconnecting Mongoose cleanly.

### Manual Actions Required in MongoDB Atlas Console (Not Automated in Code)
> The items below **must** be configured and verified directly in MongoDB Atlas before production launch:

1. **Automated Backups (M10+ Dedicated Cluster):**
   - Enable **Cloud Backup** with daily snapshots (recommended retention: 7 daily, 4 weekly, 12 monthly snapshots).
   - Note: Free-tier `M0` clusters do **not** include automated Cloud Backup or Point-in-Time Recovery; upgrade to `M10+` for production SLAs or schedule external `mongodump` jobs to encrypted object storage.
2. **Point-in-Time Recovery (PITR):**
   - Enable Continuous Cloud Backup / PITR (available on `M10+`) with at least a 24–72 hour restore window to recover from accidental writes or corruption.
3. **Restore Procedure & Periodic Drills:**
   - Document and test restoring a snapshot into a **separate staging cluster** at least once per quarter; verify `bookings`, `tickets`, `payments`, `users`, and `seatinventories` counts and index integrity before promoting.
4. **Network & Access Restrictions:**
   - Remove `0.0.0.0/0` from Atlas Network Access; allowlist only Render static outbound IPs (or VPC peering/PrivateLink).
   - Use a dedicated least-privilege database user (`readWrite` on `traintrack_db` only, not `atlasAdmin`), and maintain separate Atlas databases/clusters for development vs. production.
