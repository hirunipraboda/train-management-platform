import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { Schedule } from '../models/Schedule.js';
import { Station } from '../models/Station.js';
import { Payment } from '../models/Payment.js';
import { Ticket } from '../models/Ticket.js';
import { fareService } from './fareService.js';
import { tripService } from './tripService.js';
import { seatInventoryService } from './seatInventoryService.js';
import { runInTransaction } from '../utils/transactionHelper.js';
import { buildSafeRegex } from '../utils/regex.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import { getColomboTodayStr, isValidDateString } from '../utils/timeUtils.js';
import {
  TRAIN_CLASSES,
  BOOKING_STATUS,
  PAYMENT_STATUS,
  TRAIN_STATUS,
  TRIP_STATUS,
  TRIP_BOOKING_STATUS,
} from '../utils/constants.js';

const generateBookingReference = async (session = null) => {
  const currentYear = new Date().getFullYear();
  let unique = false;
  let reference = '';
  while (!unique) {
    const randomSixDigits = Math.floor(100000 + Math.random() * 900000);
    reference = `TL-${currentYear}-${randomSixDigits}`;
    const existing = await Booking.findOne({ bookingReference: reference }).session(session);
    if (!existing) {
      unique = true;
    }
  }
  return reference;
};

export const bookingService = {
  async getAllBookings(filter = {}) {
    if (mongoose.connection.readyState !== 1) {
      return filter.paginated
        ? { items: [], meta: buildPaginationMeta({ page: 1, limit: 20, total: 0 }) }
        : [];
    }

    const query = {};
    if (filter.bookingStatus && Object.values(BOOKING_STATUS).includes(filter.bookingStatus)) {
      query.bookingStatus = filter.bookingStatus;
    }
    if (filter.paymentStatus && Object.values(PAYMENT_STATUS).includes(filter.paymentStatus)) {
      query.paymentStatus = filter.paymentStatus;
    }
    if (filter.userId) {
      const ownershipClauses = [{ user: filter.userId }];
      if (filter.userEmail) {
        ownershipClauses.push({ 'passengerDetails.email': String(filter.userEmail).toLowerCase() });
      }
      query.$or = ownershipClauses;
    }

    const { page, limit, skip } = parsePagination(filter, { defaultLimit: 20, maxLimit: 100 });

    const [items, total] = await Promise.all([
      Booking.find(query)
        .populate('train')
        .populate('route')
        .populate('schedule')
        .populate('tripId')
        .populate('originStation')
        .populate('destinationStation')
        .populate('paymentId', '-cardholderName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Booking.countDocuments(query),
    ]);

    if (filter.paginated) {
      return { items, meta: buildPaginationMeta({ page, limit, total }) };
    }
    return items;
  },

  async getBookingById(id) {
    if (mongoose.connection.readyState !== 1) {
      const err = new Error('Database is not connected');
      err.statusCode = 503;
      throw err;
    }

    let booking = null;
    if (mongoose.isValidObjectId(id)) {
      booking = await Booking.findById(id)
        .populate('train')
        .populate('route')
        .populate('schedule')
        .populate('tripId')
        .populate('originStation')
        .populate('destinationStation')
        .populate('seatIds')
        .populate('paymentId', '-cardholderName');
    }

    if (!booking) {
      booking = await Booking.findOne({ bookingReference: String(id).toUpperCase().trim() })
        .populate('train')
        .populate('route')
        .populate('schedule')
        .populate('tripId')
        .populate('originStation')
        .populate('destinationStation')
        .populate('seatIds')
        .populate('paymentId', '-cardholderName');
    }

    return booking;
  },

  async getTicketsForBooking(id) {
    const booking = await this.getBookingById(id);
    if (!booking) {
      const err = new Error(`Booking not found with ID or reference '${id}'.`);
      err.statusCode = 404;
      throw err;
    }
    return await Ticket.find({ bookingId: booking._id })
      .populate('originStation', 'name code')
      .populate('destinationStation', 'name code');
  },

  async createBooking({
    scheduleId,
    tripId = null,
    originStationId,
    destinationStationId,
    travelDate,
    trainClass = TRAIN_CLASSES.SECOND,
    passengers = 1,
    passengerDetails = [],
    requestedSeatIds = [],
    idempotencyKey = null,
    userId = null,
  }) {
    if (mongoose.connection.readyState !== 1) {
      const err = new Error('Database is not connected');
      err.statusCode = 503;
      throw err;
    }

    // 0. Duplicate booking prevention via idempotencyKey
    if (idempotencyKey) {
      const existingByKey = await Booking.findOne({ idempotencyKey: String(idempotencyKey).trim() });
      if (existingByKey) {
        const err = new Error(`Duplicate booking request. Booking '${existingByKey.bookingReference}' already exists for this idempotencyKey.`);
        err.statusCode = 409;
        err.bookingReference = existingByKey.bookingReference;
        throw err;
      }
    }

    // 1. Validate Schedule ID
    if (!scheduleId || !mongoose.isValidObjectId(scheduleId)) {
      const err = new Error('A valid railway scheduleId is required.');
      err.statusCode = 400;
      throw err;
    }

    const schedule = await Schedule.findById(scheduleId)
      .populate('trainId')
      .populate({
        path: 'routeId',
        populate: [{ path: 'originStation' }, { path: 'destinationStation' }, { path: 'stops.station' }],
      });

    if (!schedule) {
      const err = new Error(`Schedule not found with ID '${scheduleId}'.`);
      err.statusCode = 404;
      throw err;
    }

    // 2. Validate Train and Schedule Status
    const train = schedule.trainId;
    if (
      schedule.suspended ||
      schedule.status === TRAIN_STATUS.CANCELLED ||
      (train && train.status === TRAIN_STATUS.CANCELLED) ||
      (train && train.active === false)
    ) {
      const err = new Error('Booking unavailable. This train or schedule is cancelled or suspended.');
      err.statusCode = 400;
      throw err;
    }

    // 3. Resolve Origin & Destination Stations
    let originStation = null;
    let destinationStation = null;

    if (originStationId && mongoose.isValidObjectId(originStationId)) {
      originStation = await Station.findById(originStationId);
    } else if (originStationId) {
      const originRx = buildSafeRegex(originStationId, { exact: true });
      originStation = await Station.findOne({
        $or: [
          { name: originRx },
          { code: String(originStationId).trim().toUpperCase() },
        ],
      });
    } else if (schedule.routeId?.originStation) {
      originStation = schedule.routeId.originStation;
    }

    if (destinationStationId && mongoose.isValidObjectId(destinationStationId)) {
      destinationStation = await Station.findById(destinationStationId);
    } else if (destinationStationId) {
      const destRx = buildSafeRegex(destinationStationId, { exact: true });
      destinationStation = await Station.findOne({
        $or: [
          { name: destRx },
          { code: String(destinationStationId).trim().toUpperCase() },
        ],
      });
    } else if (schedule.routeId?.destinationStation) {
      destinationStation = schedule.routeId.destinationStation;
    }

    if (!originStation || !destinationStation) {
      const err = new Error('Valid origin and destination stations are required.');
      err.statusCode = 400;
      throw err;
    }

    // 4. Validate Same Origin & Destination
    if (originStation._id.toString() === destinationStation._id.toString()) {
      const err = new Error('Origin and destination stations cannot be the same.');
      err.statusCode = 400;
      throw err;
    }

    // 5. Validate Segment Order on Route
    const segment = seatInventoryService.resolveSegmentStopOrders(
      schedule.routeId,
      originStation._id,
      destinationStation._id
    );
    if (!segment) {
      const err = new Error(
        `Invalid journey segment: '${originStation.name}' must precede '${destinationStation.name}' on this route.`
      );
      err.statusCode = 400;
      throw err;
    }

    // 6. Validate Travel Date (Asia/Colombo, not in the past)
    if (!travelDate) {
      const err = new Error('Travel date is required.');
      err.statusCode = 400;
      throw err;
    }
    const travelDateStr = isValidDateString(travelDate)
      ? travelDate.trim()
      : new Date(travelDate).toISOString().split('T')[0];

    const todayStr = getColomboTodayStr();
    if (travelDateStr < todayStr) {
      const err = new Error('Travel date cannot be in the past.');
      err.statusCode = 400;
      throw err;
    }

    // 7. Validate Train Class
    const upperClass = trainClass ? trainClass.toUpperCase() : '';
    if (!Object.values(TRAIN_CLASSES).includes(upperClass)) {
      const err = new Error(
        `Invalid train class '${trainClass}'. Must be one of: ${Object.values(TRAIN_CLASSES).join(', ')}.`
      );
      err.statusCode = 400;
      throw err;
    }

    // 8. Validate Passenger Count
    const numPassengers = Number(passengers);
    if (!Number.isInteger(numPassengers) || numPassengers < 1 || numPassengers > 10) {
      const err = new Error('Passenger count must be an integer between 1 and 10.');
      err.statusCode = 400;
      throw err;
    }

    const validPassengerDetails = Array.isArray(passengerDetails) ? passengerDetails : [];
    if (validPassengerDetails.length > 0 && !validPassengerDetails[0]?.name) {
      const err = new Error('Primary passenger full name is required.');
      err.statusCode = 400;
      throw err;
    }

    // 9. Authoritative Backend Fare Calculation
    const calculated = await fareService.calculateFare({
      origin: originStation.name,
      destination: destinationStation.name,
      trainClass: upperClass,
      passengers: numPassengers,
    });

    const farePerPassenger = calculated.farePerPassenger;
    const subtotal = calculated.totalFare;
    const serviceFee = 0;
    const totalAmount = subtotal + serviceFee;

    // 9.5 Ensure static coach/seat catalog exists outside the booking transaction
    await seatInventoryService.ensureCoachesAndSeatsForTrain(train || schedule.trainId);

    // 10. Transactional Trip Resolution, Seat Locking & Booking Creation
    const savedBookingId = await runInTransaction(async (session) => {
      const trip = tripId && mongoose.isValidObjectId(tripId)
        ? await tripService.getTripById(tripId)
        : await tripService.ensureTripForScheduleAndDate(schedule, travelDateStr, { session });

      if (!trip) {
        const err = new Error('TrainTrip could not be resolved for this schedule and date.');
        err.statusCode = 404;
        throw err;
      }

      if (trip.tripStatus === TRIP_STATUS.CANCELLED || trip.bookingStatus !== TRIP_BOOKING_STATUS.OPEN) {
        const err = new Error(`Booking is ${trip.bookingStatus} for this trip (status: ${trip.tripStatus}).`);
        err.statusCode = 400;
        throw err;
      }

      const bookingReference = await generateBookingReference(session);

      const newBooking = new Booking({
        bookingReference,
        user: userId || null,
        train: train ? train._id : schedule.trainId,
        route: schedule.routeId._id || schedule.routeId,
        schedule: schedule._id,
        tripId: trip._id,
        fromStopOrder: segment.fromStopOrder,
        toStopOrder: segment.toStopOrder,
        originStation: originStation._id,
        destinationStation: destinationStation._id,
        travelDate: travelDateStr,
        departureTime: schedule.departureTime,
        arrivalTime: schedule.arrivalTime,
        trainClass: upperClass,
        passengers: numPassengers,
        passengerDetails: validPassengerDetails,
        farePerPassenger,
        subtotal,
        serviceFee,
        totalAmount,
        currency: 'LKR',
        bookingStatus: BOOKING_STATUS.PENDING_PAYMENT,
        paymentStatus: PAYMENT_STATUS.PENDING,
        paymentId: null,
        ...(idempotencyKey ? { idempotencyKey: String(idempotencyKey).trim() } : {}),
      });

      const lockResult = await seatInventoryService.lockSeatsForBooking({
        trip,
        trainClass: upperClass,
        fromStopOrder: segment.fromStopOrder,
        toStopOrder: segment.toStopOrder,
        passengers: numPassengers,
        bookingId: newBooking._id,
        requestedSeatIds,
        session,
      });

      newBooking.seatIds = lockResult.seatIds;
      await newBooking.save({ session });

      return newBooking._id;
    });

    return await this.getBookingById(savedBookingId);
  },

  async cancelBooking(id) {
    if (mongoose.connection.readyState !== 1) {
      const err = new Error('Database is not connected');
      err.statusCode = 503;
      throw err;
    }

    const result = await runInTransaction(async (session) => {
      let booking = null;
      if (mongoose.isValidObjectId(id)) {
        booking = await Booking.findById(id).populate('tripId').session(session);
      }
      if (!booking) {
        booking = await Booking.findOne({ bookingReference: String(id).toUpperCase().trim() })
          .populate('tripId')
          .session(session);
      }

      if (!booking) {
        const err = new Error(`Booking not found with ID or reference '${id}'.`);
        err.statusCode = 404;
        throw err;
      }

      if (booking.bookingStatus === BOOKING_STATUS.CANCELLED) {
        const err = new Error('This booking is already cancelled.');
        err.statusCode = 400;
        throw err;
      }

      // Release locked/booked seats
      await seatInventoryService.releaseSeatsForBooking(booking._id, session);

      // Cancel any issued tickets
      await Ticket.updateMany(
        { bookingId: booking._id },
        { $set: { status: 'CANCELLED' } },
        { session }
      );

      let refundAmount = 0;
      let refundStatus = 'NONE';
      let message = 'Booking cancelled and reserved seats released.';

      if (booking.paymentStatus === PAYMENT_STATUS.PAID && booking.paymentId) {
        const tripCancelled = booking.tripId?.tripStatus === TRIP_STATUS.CANCELLED;
        const depTime = booking.tripId?.scheduledDeparture;
        const hoursUntilDeparture = depTime ? (depTime.getTime() - Date.now()) / 3600000 : 48;

        // 100% refund if trip was cancelled by railway or >=24h prior; 80% refund otherwise
        const refundRate = tripCancelled || hoursUntilDeparture >= 24 ? 1.0 : 0.8;
        refundAmount = Math.round(booking.totalAmount * refundRate * 100) / 100;
        refundStatus = 'PROCESSED';

        const refundRef = `REF-${Date.now().toString(36).toUpperCase()}`;
        await Payment.findByIdAndUpdate(
          booking.paymentId,
          {
            $set: {
              status: PAYMENT_STATUS.REFUNDED,
              refundAmount,
              refundedAt: new Date(),
              refundReference: refundRef,
            },
          },
          { session }
        );

        booking.paymentStatus = PAYMENT_STATUS.REFUNDED;
        message = `Booking cancelled, seats released, and LKR ${refundAmount} refund processed.`;
      }

      booking.bookingStatus = BOOKING_STATUS.CANCELLED;
      booking.cancelledAt = new Date();
      booking.refundAmount = refundAmount;
      booking.refundStatus = refundStatus;
      await booking.save({ session });

      return { bookingId: booking._id, refundAmount, refundStatus, message };
    });

    const populated = await this.getBookingById(result.bookingId);
    return {
      booking: populated,
      refundAmount: result.refundAmount,
      refundStatus: result.refundStatus,
      message: result.message,
    };
  },
};
