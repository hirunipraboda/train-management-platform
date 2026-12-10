# **TrainTrack Sri Lanka**

### **Railway Information, Ticket Booking, Live Tracking & Administration Platform**

[Live Demo](https://train-management-platform-j6f5.vercel.app/?utm_source=chatgpt.com)\
[React](https://react.dev/?utm_source=chatgpt.com)\
[Node.js](https://nodejs.org/?utm_source=chatgpt.com)\
[MongoDB](https://www.mongodb.com/?utm_source=chatgpt.com)\
[Vercel](https://vercel.com/?utm_source=chatgpt.com)

**TrainTrack** is a full-stack MERN railway information, ticket booking, live tracking, and administration platform designed for the Sri Lankan railway domain.

The platform provides passengers with a convenient way to explore railway routes, search train schedules, check seat availability, book tickets, calculate fares, and monitor train movements. It also provides a dedicated administration portal for managing railway operations, bookings, passengers, schedules, and system analytics.

**Live Application:** [https://train-management-platform-j6f5.vercel.app/](https://train-management-platform-j6f5.vercel.app/?utm_source=chatgpt.com)

**GitHub Repository:** [https://github.com/hirunipraboda/train-management-platform](https://github.com/hirunipraboda/train-management-platform?utm_source=chatgpt.com)

**Backend API:** [https://train-management-platform.vercel.app/api](https://train-management-platform.vercel.app/api?utm_source=chatgpt.com)

> **Important – Demo Payment Notice:** TrainTrack currently operates in Demo Payment Mode (`PAYMENT_MODE=demo`) for academic evaluation and demonstration. All checkout transactions, payment references (`DEMO-PAY-*` / `DEMO-TXN-*`), and e-tickets are simulated records. No real money is charged.

## **Table of Contents**

1. Project Overview
2. Key Features
3. Technology Stack
4. System Architecture
5. Security & Performance
6. Project Structure
7. API Documentation
8. Environment Variables
9. Installation & Setup
10. Testing & CI/CD
11. Deployment
12. Future Enhancements

## **1. Project Overview**

TrainTrack aims to provide a centralized digital railway management solution that improves the accessibility of railway information and simplifies passenger interactions with railway services.

The system consists of two primary interfaces:

**Passenger Portal**

Enables passengers to search for train journeys, view schedules, check seat availability, book tickets, make simulated payments, access electronic tickets, and report railway-related issues.

**Administration Portal**

Provides administrators with tools to manage railway resources, including trains, stations, routes, schedules, fares, passengers, bookings, feedback, and operational reports.

The application follows a modular full-stack architecture using React for the frontend, Node.js and Express.js for backend services, and MongoDB for persistent data storage.

## **2. Key Features**

### **2.1 Passenger Portal**

**1. Railway Homepage**

- Responsive homepage with a cinematic railway hero video.
- Mobile-friendly video fallbacks and reduced-motion support.
- Animated railway network statistics, including 1,508+ KM and 300+ trains.
- Featured Sri Lankan trains:
  - Podi Menike
  - Udarata Menike
  - Yal Devi
  - Ruhunu Kumari
  - Udaya Devi
  - Meenagaya
- Railway history and informational sections.

**2. Train Routes & Schedule Search**

- Searchable railway station dropdowns displaying station names and codes.
- Search journeys using departure and destination stations.
- Direct and intermediate-stop route matching.
- Date-based journey searching.
- Service-type filters:
  - Express
  - Intercity
  - Slow/Normal
- Overnight journey arrival handling using the `Asia/Colombo` timezone.

**3. Seat Availability & Ticket Booking**

- Real-time seat availability checking.
- Segment-based seat inventory management.
- Seat locking to prevent conflicting reservations.
- MongoDB ACID transactions for safe concurrent bookings.
- Server-side fare calculation.
- Support for First, Second, and Third Class bookings.
- Passenger profile autofill during booking.
- Manual editing of autofilled passenger details.

**4. Demo Payment & Electronic Tickets**

- Simulated card payment checkout.
- Explicit demo payment disclosure.
- Test payment failure scenarios.
- Failed transactions are recorded without issuing tickets.
- Printable electronic boarding passes.
- QR-code-based ticket verification using HMAC-SHA256 signed payloads.
- Secure QR signing through `TICKET_QR_SECRET`.

**5. My Bookings**

- View personal booking history.
- Paginated booking dashboard.
- Filter bookings by status.
- View booking details and electronic tickets.
- Cancel eligible bookings.
- Release reserved seats when bookings are cancelled.

**6. Railway Fare Calculator**

- Calculate fares based on origin and destination.
- Class-based fare calculation.
- Popular Sri Lankan railway routes.
- LKR-based fare display.

**7. Live Railway Tracking**

- Interactive railway tracking map.
- OpenStreetMap integration.
- React-Leaflet map visualization.
- Railway corridor and station markers.
- Train position monitoring.
- GPS and station-reported position support.
- Explicit tracking data freshness indicators:
  - GPS
  - Station Reported
  - Estimated
  - Stale

**8. Passenger Feedback & Reviews**

- Submit train-specific ratings.
- Star-based rating system.
- Passenger reviews and comments.
- Feedback management and moderation through the admin portal.

**9. Railway Issue Reporting**

Passengers can report railway-related issues using structured categories:

- Train delays
- Overcrowding
- Unsafe conditions
- Cleanliness
- Broken facilities
- Staff service
- Other issues

Features include:

- Unique issue tracking IDs (`TT-*`).
- Issue lifecycle tracking.
- Status updates:
  - `UNDER_REVIEW`
  - `IN_PROGRESS`
  - `RESOLVED`

**10. Passenger Authentication & Profile**

- Passenger registration.
- Secure login and logout.
- JWT-based authentication.
- Session validation through `/api/auth/me`.
- Profile dropdown with avatar initials.
- Server-side session revocation.

### **2.2 Dedicated Administration Portal**

The administration portal is accessible through `/admin/login`.

Administrators can also be redirected automatically when entering administrator credentials through the standard login page.

**1. Admin Dashboard**

- Live statistics retrieved from MongoDB.
- Total passengers.
- Total trains.
- Total stations.
- Total routes.
- Total schedules.
- Total bookings.
- Confirmed, pending, and cancelled booking statistics.
- Open issue counts.
- Recent system activity.

**2. Train Management**

- Create new trains.
- Edit train information.
- Search and filter trains.
- Update train statuses.
- Activate and deactivate trains.

**3. Station Management**

- Manage railway stations.
- Configure station names and codes.
- Manage provinces.
- Maintain station geographical coordinates.
- Reference-protected station deactivation.

**4. Route Management**

- Create and configure railway routes.
- Define origin and destination stations.
- Manage intermediate stops.
- Configure route distances.
- Activate and deactivate routes.

**5. Schedule Management**

- Create and manage train schedules.
- Configure departure and arrival times.
- Manage operating days.
- Handle schedule suspensions.
- Configure date-based exceptions.

**6. Booking Management**

- Search bookings using booking references.
- Filter bookings by status.
- View booking and ticket details.
- Manage booking cancellations.

**7. Fare Management**

- Manage railway fares.
- Configure fares by origin and destination.
- Configure class-based fares.
- Manage passenger-type fare records.

**8. Passenger Management**

- Search passenger accounts.
- View passenger information.
- View booking counts using MongoDB `$facet` aggregation.
- Suspend passenger accounts.
- Reactivate passenger accounts.

**9. Live Tracking Monitor**

- Dedicated administrator tracking interface.
- Railway telemetry visualization.
- Interactive OpenStreetMap integration.
- React-Leaflet map.

**10. Passenger Feedback Moderation**

- Review passenger feedback.
- View ratings and comments.
- Moderate submitted feedback.

**11. Issue Report Management**

- Monitor open railway issues.
- View issue tracking information.
- Update issue statuses.
- Add administrator resolution notes.
- Open-issue badge counter through `/api/admin/issues/open-count`.

**12. Reports & Analytics**

- Booking trend analysis.
- Booking status distribution.
- Issue category breakdown.
- Aggregated administrative reports.

**13. Admin Profile & Security**

- Administrator profile management.
- Audit log viewer.
- Password rotation.
- Automatic session invalidation after password changes.
- Mandatory default-password change popup until the initial password is changed.

## **3. Technology Stack**

TrainTrack is developed using the MERN stack with additional libraries and tools for authentication, mapping, testing, and deployment.

| Layer                | Technologies                          |
| -------------------- | ------------------------------------- |
| Frontend             | React 18, Vite 6                      |
| Routing              | React Router 7                        |
| Styling              | Tailwind CSS 3                        |
| HTTP Client          | Axios                                 |
| Icons                | Lucide React                          |
| Mapping              | Leaflet, React-Leaflet, OpenStreetMap |
| Backend              | Node.js 22, Express 4                 |
| Backend Architecture | ES Modules (ESM)                      |
| ODM                  | Mongoose 9                            |
| Database Driver      | MongoDB Driver 7                      |
| Database             | MongoDB Atlas                         |
| Authentication       | Custom HS256 JWT                      |
| Password Security    | Node.js Crypto, scrypt                |
| Testing – Backend    | Node.js Native Test Runner            |
| Testing – Frontend   | Vitest, React Testing Library, jsdom  |
| Database Testing     | mongodb-memory-server                 |
| CI/CD                | GitHub Actions                        |
| Frontend Hosting     | Vercel                                |
| Backend Hosting      | Vercel Serverless Functions           |

## **4. System Architecture**

TrainTrack follows a client-server architecture with a modular backend and centralized database.

### **High-Level Architecture**

```
              PASSENGERS / ADMINISTRATORS
                         |
                         v
                REACT FRONTEND
                   (Vercel)
                         |
                         | Axios / HTTP
                         v
                 EXPRESS REST API
                   (Vercel)
                         |
           +-------------+-------------+
           |             |             |
           v             v             v
       Controllers   Middleware     Services
           |             |             |
           +-------------+-------------+
                         |
                         v
                   MONGOOSE ODM
                         |
                         v
                   MONGODB ATLAS
                         |
          +--------------+--------------+
          |              |              |
          v              v              v
       Passenger      Railway       Booking &
       Accounts       Resources      Payments
```

### **Main Backend Modules**

- Authentication
- Administration
- Train Management
- Station Management
- Route Management
- Schedule Management
- Booking Management
- Seat Inventory
- Payment Processing
- Ticket Generation
- Fare Management
- Live Tracking
- Passenger Feedback
- Issue Reporting
- Analytics and Reporting

### **Database**

MongoDB Atlas is used as the primary database.

The system uses a MongoDB replica set to support multi-document ACID transactions, particularly for booking and seat inventory operations.

## **5. Security & Performance**

Security, data integrity, and application performance are important considerations in TrainTrack.

### **5.1 Authentication & Authorization**

- Password hashing using `crypto.scryptSync`.
- Timing-safe password comparison using `crypto.timingSafeEqual`.
- Custom HS256 JWT authentication.
- Short-lived authentication tokens:
  - Admin: 4 hours.
  - Passenger: 24 hours.
- Server-side token revocation using `tokenVersion`.
- Password-change validation using `passwordChangedAt`.
- Suspended account rejection.
- Role-based access control:
  - `PASSENGER`
  - `OPERATOR`
  - `ADMIN`
- Booking ownership verification through `hasBookingAccess`.
- Protection against Broken Object Level Authorization (BOLA) and IDOR vulnerabilities.
- Separate cryptographic secrets for JWT and ticket QR signing.

### **5.2 API Security**

- Environment-aware CORS allowlisting.
- No wildcard CORS configuration with credentials.
- Regex metacharacter escaping to reduce ReDoS and NoSQL regex injection risks.
- Maximum search regex length of 100 characters.
- Sliding-window rate limiting.
- HTTP 429 responses for rate-limit violations.
- Rate limiting on:
  - Passenger login and registration.
  - Administrator login.
  - Bookings.
  - Payments.
  - Issue reporting.
  - Feedback submission.

### **5.3 Security Headers**

The application implements security headers, including:

- `X-Content-Type-Options`
- `X-Frame-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- Content Security Policy (CSP)
- HTTP Strict Transport Security (HSTS) in production.

Additional protections:

- `X-Powered-By` disabled.
- Request body size limited to 100 KB.
- Production error masking.
- Request ID correlation through `X-Request-Id`.

### **5.4 Database & Performance Optimization**

- Compound MongoDB indexes on Booking, Feedback, and TransportIssue collections.
- Database-level pagination.
- Maximum pagination limits.
- MongoDB ACID transactions for booking integrity.
- Cached MongoDB connection promises for serverless deployment.
- Lazy backend initialization.
- Serverless-compatible Express application.

### **5.5 Frontend Optimization**

- React route-based lazy loading.
- 31 lazy-loaded routes and layouts.
- Lazy loading of Leaflet JavaScript and CSS.
- Vite vendor chunk splitting.
- Separate React and Leaflet vendor bundles.
- Responsive media fallbacks.

**Homepage JavaScript optimization:**

| Metric                | Before | After  |
| --------------------- | ------ | ------ |
| Raw JavaScript        | 916 KB | 341 KB |
| Gzip JavaScript       | —      | 105 KB |
| Reduction in raw size | —      | 62.8%  |

The production build completed with zero build warnings.

## **6. Project Structure**

```
train-management-platform/
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── backend/
│   │
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   ├── corsConfig.js
│   │   │   ├── paymentConfig.js
│   │   │   └── secrets.js
│   │   │
│   │   ├── controllers/
│   │   │   ├── Auth
│   │   │   ├── Admin
│   │   │   ├── Booking
│   │   │   ├── Payment
│   │   │   ├── Issue
│   │   │   ├── Feedback
│   │   │   ├── Tracking
│   │   │   └── Timetable
│   │   │
│   │   ├── middleware/
│   │   │   ├── authMiddleware
│   │   │   ├── rateLimiter
│   │   │   ├── securityHeaders
│   │   │   ├── requestId
│   │   │   └── errorHandler
│   │   │
│   │   ├── models/
│   │   │   └── Mongoose Schemas
│   │   │
│   │   ├── routes/
│   │   │   └── Modular Express Routers
│   │   │
│   │   ├── seed/
│   │   │   ├── Database Seed Scripts
│   │   │   └── initAdmin.js
│   │   │
│   │   ├── services/
│   │   │   ├── Business Logic
│   │   │   ├── Seat Inventory
│   │   │   ├── Trip Search
│   │   │   └── Live Tracking Providers
│   │   │
│   │   ├── utils/
│   │   │   ├── jwt
│   │   │   ├── pagination
│   │   │   ├── regex
│   │   │   ├── transactionHelper
│   │   │   ├── timeUtils
│   │   │   └── constants
│   │   │
│   │   └── server.js
│   │
│   ├── tests/
│   │
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   │
│   ├── public/
│   │   └── Static Assets & Hero Video
│   │
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin
│   │   │   ├── auth
│   │   │   ├── booking
│   │   │   ├── fare
│   │   │   ├── feedback
│   │   │   ├── home
│   │   │   ├── issues
│   │   │   ├── routes
│   │   │   └── tracking
│   │   │
│   │   ├── context/
│   │   │   ├── AuthContext
│   │   │   └── AdminAuthContext
│   │   │
│   │   ├── hooks/
│   │   │   └── useLiveTracking
│   │   │
│   │   ├── layouts/
│   │   │   ├── MainLayout
│   │   │   ├── Navbar
│   │   │   ├── Footer
│   │   │   └── AdminLayout
│   │   │
│   │   ├── pages/
│   │   │   ├── Passenger Pages
│   │   │   └── Admin Portal Pages
│   │   │
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── adminApi.js
│   │   │   └── Domain API Services
│   │   │
│   │   └── test/
│   │
│   ├── vercel.json
│   ├── .env.example
│   └── package.json
│
└── README.md
```

## **7. API Documentation**

**Base URL:**

```
https://train-management-platform.vercel.app/api
```

### **API Endpoint Overview**

| Module           | HTTP Method | Endpoint                          | Access        |
| ---------------- | ----------- | --------------------------------- | ------------- |
| Health           | GET         | `/api/health`                     | Public        |
| Health           | GET         | `/api/health/ready`               | Public        |
| Passenger Auth   | POST        | `/api/auth/register`              | Public        |
| Passenger Auth   | POST        | `/api/auth/login`                 | Public        |
| Passenger Auth   | GET         | `/api/auth/me`                    | Passenger JWT |
| Passenger Auth   | POST        | `/api/auth/logout`                | Passenger JWT |
| Trains           | GET         | `/api/trains`                     | Public        |
| Stations         | GET         | `/api/stations`                   | Public        |
| Routes           | GET         | `/api/routes`                     | Public        |
| Schedules        | GET         | `/api/schedules`                  | Public        |
| Trip Search      | GET         | `/api/trips/search`               | Public        |
| Availability     | GET         | `/api/availability/trips/:tripId` | Public        |
| Fares            | GET         | `/api/fares`                      | Public        |
| Fare Calculator  | POST        | `/api/fares/calculate`            | Public        |
| Bookings         | GET         | `/api/bookings`                   | Passenger JWT |
| Bookings         | POST        | `/api/bookings`                   | Passenger JWT |
| Booking Details  | GET         | `/api/bookings/:id`               | Owner/Admin   |
| Tickets          | GET         | `/api/bookings/:id/tickets`       | Owner/Admin   |
| Cancellation     | PUT         | `/api/bookings/:id/cancel`        | Owner/Admin   |
| Payment Config   | GET         | `/api/payments/config`            | Public        |
| Payment Creation | POST        | `/api/payments/create`            | Passenger JWT |
| Payment Details  | GET         | `/api/payments/:id`               | Passenger JWT |
| Tracking         | GET         | `/api/tracking/trains`            | Public        |
| Tracking         | GET         | `/api/tracking/routes`            | Public        |
| Tracking         | GET         | `/api/tracking/stations`          | Public        |
| Tracking         | GET         | `/api/tracking/status`            | Public        |
| Feedback         | GET/POST    | `/api/feedback`                   | Public        |
| Issues           | GET/POST    | `/api/issues`                     | Public        |
| Issue Management | PUT         | `/api/issues/:id/status`          | Admin         |
| Issue Management | DELETE      | `/api/issues/:id`                 | Admin         |

### **Administration API**

The administration API is available under:

```
/api/admin/*
```

It includes endpoints for:

- Authentication
- Dashboard statistics
- Analytics
- Train management
- Station management
- Route management
- Schedule management
- Booking management
- Fare management
- Passenger management
- Feedback management
- Issue management
- Audit logs

**Authentication:** Administrator endpoints require an authorized `ADMIN` JWT, except the administrator login endpoint.

## **8. Environment Variables**

Create environment files using the supplied `.env.example` files.

### **Backend Configuration**

Location:

```
backend/.env
```

| Variable                 | Required    | Description                          |
| ------------------------ | ----------- | ------------------------------------ |
| `PORT`                   | Local       | Server port. Default: 5000           |
| `NODE_ENV`               | Yes         | `development` or `production`        |
| `MONGODB_URI`            | Yes         | MongoDB Atlas connection string      |
| `CLIENT_ORIGINS`         | Production  | Comma-separated frontend origins     |
| `CLIENT_URL`             | Optional    | Primary frontend URL                 |
| `JWT_SECRET`             | Production  | JWT signing secret, minimum 32 bytes |
| `TICKET_QR_SECRET`       | Production  | QR signing secret, minimum 32 bytes  |
| `PAYMENT_MODE`           | Yes         | `demo` or `production`               |
| `ADMIN_INITIAL_USERNAME` | Recommended | Initial administrator username       |
| `ADMIN_INITIAL_PASSWORD` | First boot  | Initial administrator password       |
| `ADMIN_INITIAL_EMAIL`    | Optional    | Initial administrator email          |

Example:

```
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

CLIENT_ORIGINS=http://localhost:5173
CLIENT_URL=http://localhost:5173

JWT_SECRET=your_secure_random_secret
TICKET_QR_SECRET=your_separate_secure_random_secret

PAYMENT_MODE=demo

ADMIN_INITIAL_USERNAME=admintrain
ADMIN_INITIAL_PASSWORD=your_secure_password
ADMIN_INITIAL_EMAIL=admin@example.com
```

Use separate, randomly generated secrets for production. Never commit `.env` files or expose credentials in public repositories.

### **Frontend Configuration**

Location:

```
frontend/.env
```

| Variable       | Required | Description          |
| -------------- | -------- | -------------------- |
| `VITE_API_URL` | Yes      | Backend API base URL |

Example for local development:

```
VITE_API_URL=http://localhost:5000/api
```

Example for production:

```
VITE_API_URL=https://train-management-platform.vercel.app/api
```

## **9. Installation & Setup**

Follow these steps to run TrainTrack locally.

### **Prerequisites**

Install the following before starting:

- Node.js `>= 20.19.0` (Node.js 22 LTS recommended).
- npm.
- MongoDB Atlas account or a local MongoDB replica set.
- Git.

### **Step 1: Clone the Repository**

```
git clone https://github.com/hirunipraboda/train-management-platform.git
```

Navigate into the project:

```
cd train-management-platform
```

### **Step 2: Configure the Backend**

Navigate to the backend directory:

```
cd backend
```

Install dependencies:

```
npm ci
```

Create the environment file:

```
cp .env.example .env
```

Configure the required environment variables, including:

- MongoDB connection string.
- JWT secret.
- Ticket QR secret.
- Payment mode.
- Initial administrator credentials.

Start the backend development server:

```
npm run dev
```

The backend will run on the configured port, normally:

```
http://localhost:5000
```

### **Step 3: Configure the Frontend**

Open another terminal and navigate to the frontend directory:

```
cd train-management-platform/frontend
```

Install dependencies:

```
npm ci
```

Create the frontend environment file:

```
cp .env.example .env
```

Configure:

```
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```
npm run dev
```

The frontend will normally be accessible at:

```
http://localhost:5173
```

### **Step 4: Access the Application**

Open the frontend URL in your browser:

```
http://localhost:5173
```

The backend API is available at:

```
http://localhost:5000/api
```

## **10. Testing & CI/CD**

TrainTrack includes automated backend and frontend tests, along with a GitHub Actions continuous integration workflow.

### **10.1 Backend Testing**

**Testing Framework:**

- Node.js Native Test Runner.
- mongodb-memory-server.
- MongoMemoryReplSet for transaction testing.

The backend includes:

- 11 automated test suites.
- 62 automated tests.

Run backend tests:

```
cd backend
npm test
```

### **10.2 Frontend Testing**

**Testing Framework:**

- Vitest.
- React Testing Library.
- jsdom.

The frontend includes:

- 4 automated test suites.
- 17 automated tests.

Run frontend tests:

```
cd frontend
npm test
```

### **10.3 Production Build**

To generate the production frontend build:

```
npm run build
```

### **10.4 GitHub Actions CI/CD**

The project uses GitHub Actions to automate testing and security checks.

Workflow location:

```
.github/workflows/ci.yml
```

The CI pipeline runs on pushes and pull requests to the `main` branch.

**Backend CI Job**

- Install dependencies using `npm ci`.
- Verify dependency installation.
- Execute the complete backend test suite.
- Run production dependency security auditing.
- Perform `npm audit --omit=dev --audit-level=high`.

**Frontend CI Job**

- Install dependencies using `npm ci`.
- Verify dependency installation.
- Execute frontend tests.
- Generate the production build.
- Run production dependency security auditing.

Both jobs execute independently on GitHub-hosted Ubuntu runners using Node.js 22 LTS.

## **11. Deployment**

TrainTrack is deployed using Vercel.

The frontend and backend are deployed as separate Vercel projects.

### **Frontend Deployment**

**Platform:** Vercel

**Configuration:**

| Setting          | Value           |
| ---------------- | --------------- |
| Root Directory   | `frontend`      |
| Framework        | Vite            |
| Build Command    | `npm run build` |
| Output Directory | `dist`          |

Environment variable:

```
VITE_API_URL=https://train-management-platform.vercel.app/api
```

The frontend includes a `vercel.json` configuration for React Router SPA routing.

**Live Frontend:**

[https://train-management-platform-j6f5.vercel.app/](https://train-management-platform-j6f5.vercel.app/?utm_source=chatgpt.com)

### **Backend Deployment**

**Platform:** Vercel

**Configuration:**

| Setting         | Value                  |
| --------------- | ---------------------- |
| Root Directory  | `backend`              |
| Install Command | `npm ci --omit=dev`    |
| Runtime         | Node.js                |
| Architecture    | Express Serverless API |

Configure the required production environment variables.

Example:

```
NODE_ENV=production

CLIENT_ORIGINS=https://train-management-platform-j6f5.vercel.app

PAYMENT_MODE=demo
```

Also configure:

- `MONGODB_URI`
- `JWT_SECRET`
- `TICKET_QR_SECRET`
- Initial administrator credentials, where required.

**Live Backend API:**

[https://train-management-platform.vercel.app/api](https://train-management-platform.vercel.app/api?utm_source=chatgpt.com)

## **12. Important Notes**

- TrainTrack is an academic software engineering project.
- The payment functionality currently operates in demo mode.
- No real financial transactions are processed.
- Electronic tickets and payment references generated in demo mode are simulated.
- Live tracking displays the available GPS, station-reported, estimated, or stale position information. It should not be interpreted as a guarantee of continuous live GPS coverage.
- Production deployment requires correctly configured environment variables, database access, and security secrets.

## **Author**

**Developed as a Full-Stack Software Engineering Project**

GitHub: [@hirunipraboda](https://github.com/hirunipraboda?utm_source=chatgpt.com)

Project Repository: [TrainTrack – Railway Management Platform](https://github.com/hirunipraboda/train-management-platform?utm_source=chatgpt.com)

Live Demo: [TrainTrack Sri Lanka](https://train-management-platform-j6f5.vercel.app/?utm_source=chatgpt.com)