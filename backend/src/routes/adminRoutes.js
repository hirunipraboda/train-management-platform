import { Router } from 'express';
import {
  adminLogin,
  adminGetMe,
  adminChangePassword,
  adminLogout,
  getDashboard,
  getAnalytics,
  getAuditLogs,
  getAdminTrains,
  createAdminTrain,
  updateAdminTrain,
  updateAdminTrainStatus,
  toggleAdminTrainActive,
  getAdminStations,
  createAdminStation,
  updateAdminStation,
  toggleAdminStationActive,
  getAdminRoutes,
  createAdminRoute,
  updateAdminRoute,
  toggleAdminRouteActive,
  getAdminSchedules,
  createAdminSchedule,
  updateAdminSchedule,
  toggleAdminScheduleSuspended,
  getAdminBookings,
  getAdminBookingDetail,
  cancelAdminBooking,
  getAdminFares,
  createAdminFare,
  updateAdminFare,
  deleteAdminFare,
  getAdminPassengers,
  getAdminPassengerDetail,
  updateAdminPassengerStatus,
  getAdminFeedback,
  getOpenIssuesCount,
  getAdminIssues,
  updateAdminIssueStatus,
} from '../controllers/adminController.js';
import { requireAuth, requireRole, validateObjectId } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/rateLimiter.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

export const adminLoginRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 10,
  keyByIdentifier: true,
  message: 'Too many administrator login attempts. Please wait 15 minutes before trying again.',
});

// Public admin login (rate-limited)
router.post('/auth/login', adminLoginRateLimiter, adminLogin);

// All subsequent admin routes require valid ADMIN JWT
const adminGuard = [requireAuth, requireRole(ROLES.ADMIN)];

router.get('/auth/me', ...adminGuard, adminGetMe);
router.put('/auth/change-password', ...adminGuard, adminChangePassword);
router.post('/auth/logout', ...adminGuard, adminLogout);

// Dashboard, Analytics & Audit
router.get('/dashboard', ...adminGuard, getDashboard);
router.get('/analytics', ...adminGuard, getAnalytics);
router.get('/audit-logs', ...adminGuard, getAuditLogs);

// Train Management
router.get('/trains', ...adminGuard, getAdminTrains);
router.post('/trains', ...adminGuard, createAdminTrain);
router.put('/trains/:id', ...adminGuard, validateObjectId('id'), updateAdminTrain);
router.patch('/trains/:id/status', ...adminGuard, validateObjectId('id'), updateAdminTrainStatus);
router.patch('/trains/:id/active', ...adminGuard, validateObjectId('id'), toggleAdminTrainActive);

// Station Management
router.get('/stations', ...adminGuard, getAdminStations);
router.post('/stations', ...adminGuard, createAdminStation);
router.put('/stations/:id', ...adminGuard, validateObjectId('id'), updateAdminStation);
router.patch('/stations/:id/active', ...adminGuard, validateObjectId('id'), toggleAdminStationActive);

// Route Management
router.get('/routes', ...adminGuard, getAdminRoutes);
router.post('/routes', ...adminGuard, createAdminRoute);
router.put('/routes/:id', ...adminGuard, validateObjectId('id'), updateAdminRoute);
router.patch('/routes/:id/active', ...adminGuard, validateObjectId('id'), toggleAdminRouteActive);

// Schedule Management
router.get('/schedules', ...adminGuard, getAdminSchedules);
router.post('/schedules', ...adminGuard, createAdminSchedule);
router.put('/schedules/:id', ...adminGuard, validateObjectId('id'), updateAdminSchedule);
router.patch('/schedules/:id/suspend', ...adminGuard, validateObjectId('id'), toggleAdminScheduleSuspended);

// Booking Management
router.get('/bookings', ...adminGuard, getAdminBookings);
router.get('/bookings/:id', ...adminGuard, getAdminBookingDetail);
router.put('/bookings/:id/cancel', ...adminGuard, cancelAdminBooking);

// Fare Management
router.get('/fares', ...adminGuard, getAdminFares);
router.post('/fares', ...adminGuard, createAdminFare);
router.put('/fares/:id', ...adminGuard, validateObjectId('id'), updateAdminFare);
router.delete('/fares/:id', ...adminGuard, validateObjectId('id'), deleteAdminFare);

// Passenger Management
router.get('/passengers', ...adminGuard, getAdminPassengers);
router.get('/passengers/:id', ...adminGuard, validateObjectId('id'), getAdminPassengerDetail);
router.patch('/passengers/:id/status', ...adminGuard, validateObjectId('id'), updateAdminPassengerStatus);

// Feedback & Issue Management
router.get('/feedback', ...adminGuard, getAdminFeedback);
router.get('/issues/open-count', ...adminGuard, getOpenIssuesCount);
router.get('/issues', ...adminGuard, getAdminIssues);
router.put('/issues/:id/status', ...adminGuard, validateObjectId('id'), updateAdminIssueStatus);

export default router;
