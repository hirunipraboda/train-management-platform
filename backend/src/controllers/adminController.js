import User, { hashPassword } from '../models/User.js';
import { signAuthToken, ADMIN_TOKEN_TTL_SECONDS } from '../utils/jwt.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { ROLES } from '../utils/constants.js';
import { adminService } from '../services/adminService.js';
import { trainService } from '../services/trainService.js';
import { stationService } from '../services/stationService.js';
import { routeService } from '../services/routeService.js';
import { scheduleService } from '../services/scheduleService.js';
import { bookingService } from '../services/bookingService.js';

const getClientIp = (req) => req.ip || req.socket?.remoteAddress || '';

// ==================== ADMIN AUTH ====================

export const adminLogin = async (req, res, next) => {
  try {
    const identifier = String(req.body.username || req.body.email || '')
      .trim()
      .toLowerCase();
    const password = String(req.body.password || '');

    if (!identifier || !password) {
      return sendError(res, 'Username and password are required.', 400);
    }

    const user = await User.findOne({
      $or: [{ username: identifier }, { email: identifier }],
    }).select('+passwordHash');

    if (!user || !user.verifyPassword(password)) {
      return sendError(res, 'Invalid administrator credentials.', 401);
    }

    if (user.role !== ROLES.ADMIN) {
      return sendError(res, 'Administrator access is restricted to authorized accounts.', 403);
    }

    if (user.status === 'SUSPENDED') {
      return sendError(res, 'This administrator account is suspended.', 403);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(
      {
        sub: user._id.toString(),
        username: user.username || user.email,
        email: user.email,
        role: user.role,
        tv: user.tokenVersion ?? 0,
      },
      ADMIN_TOKEN_TTL_SECONDS
    );

    await adminService.recordAuditLog({
      admin: user,
      action: 'ADMIN_LOGIN',
      resourceType: 'AUTH',
      resourceId: user._id.toString(),
      summary: `Administrator ${user.username || user.email} signed in`,
      ipAddress: getClientIp(req),
    });

    return sendSuccess(res, {
      token,
      admin: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

export const adminGetMe = async (req, res) => {
  if (!req.user || typeof req.user.toSafeJSON !== 'function') {
    return sendError(res, 'Administrator session is invalid.', 401);
  }
  return sendSuccess(res, { admin: req.user.toSafeJSON() });
};

export const adminChangePassword = async (req, res, next) => {
  try {
    const currentPassword = String(req.body.currentPassword || '');
    const newPassword = String(req.body.newPassword || '');

    if (!currentPassword || !newPassword) {
      return sendError(res, 'Current password and new password are required.', 400);
    }
    if (newPassword.length < 8) {
      return sendError(res, 'New password must be at least 8 characters long.', 400);
    }
    if (currentPassword === newPassword) {
      return sendError(res, 'New password must be different from your current password.', 400);
    }

    const admin = await User.findById(req.user._id).select('+passwordHash');
    if (!admin || !admin.verifyPassword(currentPassword)) {
      return sendError(res, 'Current password is incorrect.', 401);
    }

    admin.passwordHash = hashPassword(newPassword);
    admin.tokenVersion = (admin.tokenVersion || 0) + 1;
    admin.passwordChangedAt = new Date();
    admin.mustChangePassword = false;
    await admin.save();

    const rotatedToken = signAuthToken(
      {
        sub: admin._id.toString(),
        username: admin.username || admin.email,
        email: admin.email,
        role: admin.role,
        tv: admin.tokenVersion,
      },
      ADMIN_TOKEN_TTL_SECONDS
    );

    await adminService.recordAuditLog({
      admin,
      action: 'CHANGE_PASSWORD',
      resourceType: 'AUTH',
      resourceId: admin._id.toString(),
      summary: `Administrator ${admin.username || admin.email} updated password`,
      ipAddress: getClientIp(req),
    });

    return sendSuccess(res, {
      message: 'Password updated successfully. All previous sessions have been invalidated.',
      token: rotatedToken,
      admin: admin.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

export const adminLogout = async (req, res, next) => {
  try {
    if (req.user && req.user._id && typeof req.user.save === 'function') {
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    }
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'ADMIN_LOGOUT',
      resourceType: 'AUTH',
      resourceId: req.user?._id?.toString() || '',
      summary: `Administrator ${req.user?.username || req.user?.email || 'admin'} signed out`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, { message: 'Signed out successfully.' });
  } catch (error) {
    return next(error);
  }
};

// ==================== DASHBOARD & ANALYTICS ====================

export const getDashboard = async (req, res, next) => {
  try {
    const data = await adminService.getDashboardOverview();
    return sendSuccess(res, data);
  } catch (error) {
    return next(error);
  }
};

export const getAnalytics = async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const data = await adminService.getAnalytics({ from, to });
    return sendSuccess(res, data);
  } catch (error) {
    return next(error);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const result = await adminService.listAuditLogs(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

// ==================== TRAINS ====================

export const getAdminTrains = async (req, res, next) => {
  try {
    const result = await adminService.listTrains(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const createAdminTrain = async (req, res, next) => {
  try {
    const created = await trainService.createTrain(req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'CREATE_TRAIN',
      resourceType: 'TRAIN',
      resourceId: created._id,
      summary: `Created train ${created.trainNumber} (${created.trainName})`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, created, 201);
  } catch (error) {
    return next(error);
  }
};

export const updateAdminTrain = async (req, res, next) => {
  try {
    const updated = await trainService.updateTrain(req.params.id, req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'UPDATE_TRAIN',
      resourceType: 'TRAIN',
      resourceId: updated._id,
      summary: `Updated train ${updated.trainNumber} (${updated.trainName})`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

export const updateAdminTrainStatus = async (req, res, next) => {
  try {
    const updated = await trainService.updateTrainStatus(req.params.id, req.body.status);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'UPDATE_TRAIN_STATUS',
      resourceType: 'TRAIN',
      resourceId: updated._id,
      summary: `Changed status of train ${updated.trainNumber} to ${updated.status}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

export const toggleAdminTrainActive = async (req, res, next) => {
  try {
    const active = Boolean(req.body.active);
    const updated = active
      ? await trainService.updateTrain(req.params.id, { active: true })
      : await trainService.deactivateTrain(req.params.id);
    await adminService.recordAuditLog({
      admin: req.user,
      action: active ? 'ACTIVATE_TRAIN' : 'DEACTIVATE_TRAIN',
      resourceType: 'TRAIN',
      resourceId: updated._id,
      summary: `${active ? 'Activated' : 'Deactivated'} train ${updated.trainNumber}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

// ==================== STATIONS ====================

export const getAdminStations = async (req, res, next) => {
  try {
    const result = await adminService.listStations(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const createAdminStation = async (req, res, next) => {
  try {
    const created = await stationService.createStation(req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'CREATE_STATION',
      resourceType: 'STATION',
      resourceId: created._id,
      summary: `Created station ${created.name} (${created.code})`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, created, 201);
  } catch (error) {
    return next(error);
  }
};

export const updateAdminStation = async (req, res, next) => {
  try {
    const updated = await stationService.updateStation(req.params.id, req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'UPDATE_STATION',
      resourceType: 'STATION',
      resourceId: updated._id,
      summary: `Updated station ${updated.name} (${updated.code})`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

export const toggleAdminStationActive = async (req, res, next) => {
  try {
    const active = Boolean(req.body.active);
    if (!active) {
      const refs = await adminService.checkStationReferences(req.params.id);
      if (refs.totalRefs > 0 && !req.body.forceDeactivate) {
        return sendError(
          res,
          `Station is referenced by ${refs.routeRefs} route(s), ${refs.scheduleRefs} schedule(s), and ${refs.bookingRefs} booking(s). It cannot be deleted; pass forceDeactivate to deactivate safely.`,
          409,
          refs
        );
      }
    }

    const updated = active
      ? await stationService.updateStation(req.params.id, { active: true })
      : await stationService.deactivateStation(req.params.id);

    await adminService.recordAuditLog({
      admin: req.user,
      action: active ? 'ACTIVATE_STATION' : 'DEACTIVATE_STATION',
      resourceType: 'STATION',
      resourceId: updated._id,
      summary: `${active ? 'Activated' : 'Deactivated'} station ${updated.name} (${updated.code})`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

// ==================== ROUTES ====================

export const getAdminRoutes = async (req, res, next) => {
  try {
    const result = await adminService.listRoutes(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const createAdminRoute = async (req, res, next) => {
  try {
    const created = await routeService.createRoute(req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'CREATE_ROUTE',
      resourceType: 'ROUTE',
      resourceId: created._id,
      summary: `Created route ${created.routeName || created.routeCode || created._id}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, created, 201);
  } catch (error) {
    return next(error);
  }
};

export const updateAdminRoute = async (req, res, next) => {
  try {
    const updated = await routeService.updateRoute(req.params.id, req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'UPDATE_ROUTE',
      resourceType: 'ROUTE',
      resourceId: updated._id,
      summary: `Updated route ${updated.routeName || updated.routeCode || updated._id}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

export const toggleAdminRouteActive = async (req, res, next) => {
  try {
    const active = Boolean(req.body.active);
    const updated = active
      ? await routeService.updateRoute(req.params.id, { active: true })
      : await routeService.deactivateRoute(req.params.id);
    await adminService.recordAuditLog({
      admin: req.user,
      action: active ? 'ACTIVATE_ROUTE' : 'DEACTIVATE_ROUTE',
      resourceType: 'ROUTE',
      resourceId: updated._id,
      summary: `${active ? 'Activated' : 'Deactivated'} route ${updated.routeName || updated._id}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

// ==================== SCHEDULES ====================

export const getAdminSchedules = async (req, res, next) => {
  try {
    const result = await adminService.listSchedules(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const createAdminSchedule = async (req, res, next) => {
  try {
    const created = await scheduleService.createSchedule(req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'CREATE_SCHEDULE',
      resourceType: 'SCHEDULE',
      resourceId: created._id,
      summary: `Created schedule ${created.scheduleCode || created.departureTime}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, created, 201);
  } catch (error) {
    return next(error);
  }
};

export const updateAdminSchedule = async (req, res, next) => {
  try {
    const updated = await scheduleService.updateSchedule(req.params.id, req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'UPDATE_SCHEDULE',
      resourceType: 'SCHEDULE',
      resourceId: updated._id,
      summary: `Updated schedule ${updated.scheduleCode || updated._id}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

export const toggleAdminScheduleSuspended = async (req, res, next) => {
  try {
    const suspended = Boolean(req.body.suspended);
    const reason = String(req.body.reason || '');
    const updated = await scheduleService.suspendSchedule(req.params.id, suspended, reason);
    await adminService.recordAuditLog({
      admin: req.user,
      action: suspended ? 'SUSPEND_SCHEDULE' : 'RESUME_SCHEDULE',
      resourceType: 'SCHEDULE',
      resourceId: updated._id,
      summary: `${suspended ? 'Suspended' : 'Resumed'} schedule ${updated.scheduleCode || updated._id}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

// ==================== BOOKINGS ====================

export const getAdminBookings = async (req, res, next) => {
  try {
    const result = await adminService.listBookings(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const getAdminBookingDetail = async (req, res, next) => {
  try {
    const detail = await adminService.getBookingDetails(req.params.id);
    if (!detail) {
      return sendError(res, 'Booking not found.', 404);
    }
    return sendSuccess(res, detail);
  } catch (error) {
    return next(error);
  }
};

export const cancelAdminBooking = async (req, res, next) => {
  try {
    const result = await bookingService.cancelBooking(req.params.id);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'CANCEL_BOOKING',
      resourceType: 'BOOKING',
      resourceId: result.booking?._id || req.params.id,
      summary: `Cancelled booking ${result.booking?.bookingReference || req.params.id}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
};

// ==================== FARES ====================

export const getAdminFares = async (req, res, next) => {
  try {
    const result = await adminService.listFares(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const createAdminFare = async (req, res, next) => {
  try {
    const created = await adminService.createFare(req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'CREATE_FARE',
      resourceType: 'FARE',
      resourceId: created._id,
      summary: `Created fare LKR ${created.amount} (${created.trainClass}/${created.passengerType})`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, created, 201);
  } catch (error) {
    if (error.code === 11000) {
      return sendError(res, 'A fare for this station pair, class, and passenger type already exists.', 409);
    }
    return next(error);
  }
};

export const updateAdminFare = async (req, res, next) => {
  try {
    const updated = await adminService.updateFare(req.params.id, req.body);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'UPDATE_FARE',
      resourceType: 'FARE',
      resourceId: updated._id,
      summary: `Updated fare ${updated._id} to LKR ${updated.amount}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

export const deleteAdminFare = async (req, res, next) => {
  try {
    const deleted = await adminService.deleteFare(req.params.id);
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'DELETE_FARE',
      resourceType: 'FARE',
      resourceId: deleted._id,
      summary: `Deleted fare record ${deleted._id}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, { id: deleted._id, deleted: true });
  } catch (error) {
    return next(error);
  }
};

// ==================== PASSENGERS ====================

export const getAdminPassengers = async (req, res, next) => {
  try {
    const result = await adminService.listPassengers(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const getAdminPassengerDetail = async (req, res, next) => {
  try {
    const detail = await adminService.getPassengerDetails(req.params.id);
    if (!detail) {
      return sendError(res, 'Passenger account not found.', 404);
    }
    return sendSuccess(res, detail);
  } catch (error) {
    return next(error);
  }
};

export const updateAdminPassengerStatus = async (req, res, next) => {
  try {
    const updated = await adminService.updatePassengerStatus(req.params.id, req.body.status);
    await adminService.recordAuditLog({
      admin: req.user,
      action: updated.status === 'SUSPENDED' ? 'SUSPEND_PASSENGER' : 'ACTIVATE_PASSENGER',
      resourceType: 'PASSENGER',
      resourceId: updated.id,
      summary: `Set passenger ${updated.email} status to ${updated.status}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};

// ==================== FEEDBACK & ISSUES ====================

export const getAdminFeedback = async (req, res, next) => {
  try {
    const result = await adminService.listFeedback(req.query);
    return sendSuccess(res, { items: result.items, summary: result.summary }, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const getOpenIssuesCount = async (req, res, next) => {
  try {
    const data = await adminService.getOpenIssuesCount();
    return sendSuccess(res, data);
  } catch (error) {
    return next(error);
  }
};

export const getAdminIssues = async (req, res, next) => {
  try {
    const result = await adminService.listIssues(req.query);
    return sendSuccess(res, result.items, 200, result.meta);
  } catch (error) {
    return next(error);
  }
};

export const updateAdminIssueStatus = async (req, res, next) => {
  try {
    const updated = await adminService.updateIssueStatusAsAdmin(req.params.id, {
      status: req.body.status,
      adminNote: req.body.adminNote,
      adminUsername: req.user?.username || req.user?.fullName || 'Admin',
    });
    await adminService.recordAuditLog({
      admin: req.user,
      action: 'UPDATE_ISSUE_STATUS',
      resourceType: 'ISSUE',
      resourceId: updated._id,
      summary: `Updated issue ${updated.reportId} status to ${updated.status}`,
      ipAddress: getClientIp(req),
    });
    return sendSuccess(res, updated);
  } catch (error) {
    return next(error);
  }
};
