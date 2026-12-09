import { bookingService } from '../services/bookingService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { ROLES } from '../utils/constants.js';

/**
 * Strict backend ownership verification for bookings.
 * - ADMIN role is permitted via existing RBAC permissions.
 * - Authenticated passenger must match booking.user (or legacy null-user booking matching their verified email).
 */
export const hasBookingAccess = (booking, reqUser) => {
  if (!booking || !reqUser) return false;
  if (reqUser.role === ROLES.ADMIN) return true;

  const userId = reqUser._id ? String(reqUser._id) : String(reqUser.id || '');
  if (booking.user) {
    const ownerId =
      typeof booking.user === 'object' && booking.user._id
        ? String(booking.user._id)
        : String(booking.user);
    return Boolean(userId) && ownerId === userId;
  }

  // Legacy pre-auth bookings (booking.user === null): allow only if primary passenger email matches verified user email
  const userEmail = String(reqUser.email || '').trim().toLowerCase();
  if (!userEmail) return false;
  const bookingEmails = (booking.passengerDetails || [])
    .map((p) => String(p?.email || '').trim().toLowerCase())
    .filter(Boolean);
  return bookingEmails.includes(userEmail);
};

export const createBooking = async (req, res, next) => {
  try {
    const {
      scheduleId,
      tripId,
      originStationId,
      destinationStationId,
      travelDate,
      trainClass,
      passengers,
      passengerDetails,
      requestedSeatIds,
      idempotencyKey,
    } = req.body;

    // Always bind ownership to the authenticated principal — never trust req.body.userId
    const booking = await bookingService.createBooking({
      scheduleId,
      tripId,
      originStationId,
      destinationStationId,
      travelDate,
      trainClass,
      passengers,
      passengerDetails,
      requestedSeatIds,
      idempotencyKey: idempotencyKey || req.headers['x-idempotency-key'] || null,
      userId: req.user._id,
    });

    return sendSuccess(res, booking, 201);
  } catch (error) {
    next(error);
  }
};

export const getBookings = async (req, res, next) => {
  try {
    const { bookingStatus, paymentStatus, page, limit } = req.query;
    const isAdmin = req.user.role === ROLES.ADMIN;

    const { items, meta } = await bookingService.getAllBookings({
      bookingStatus,
      paymentStatus,
      page,
      limit,
      paginated: true,
      userId: isAdmin ? null : req.user._id,
      userEmail: isAdmin ? null : req.user.email,
    });
    return sendSuccess(res, items, 200, meta);
  } catch (error) {
    next(error);
  }
};

export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const booking = await bookingService.getBookingById(id);
    if (!booking) {
      return sendError(res, `Booking not found with ID or reference '${id}'`, 404);
    }
    if (!hasBookingAccess(booking, req.user)) {
      return sendError(res, 'You do not have permission to view this booking.', 403);
    }
    return sendSuccess(res, booking);
  } catch (error) {
    next(error);
  }
};

export const getBookingTickets = async (req, res, next) => {
  try {
    const booking = await bookingService.getBookingById(req.params.id);
    if (!booking) {
      return sendError(res, `Booking not found with ID or reference '${req.params.id}'`, 404);
    }
    if (!hasBookingAccess(booking, req.user)) {
      return sendError(res, 'You do not have permission to view tickets for this booking.', 403);
    }
    const tickets = await bookingService.getTicketsForBooking(req.params.id);
    return sendSuccess(res, tickets, 200, { count: tickets.length });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await bookingService.getBookingById(id);
    if (!existing) {
      return sendError(res, `Booking not found with ID or reference '${id}'`, 404);
    }
    if (!hasBookingAccess(existing, req.user)) {
      return sendError(res, 'You do not have permission to cancel this booking.', 403);
    }
    const result = await bookingService.cancelBooking(id);
    return sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};
