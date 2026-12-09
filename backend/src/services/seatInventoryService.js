import crypto from 'crypto';
import mongoose from 'mongoose';
import { Coach } from '../models/Coach.js';
import { Seat } from '../models/Seat.js';
import { SeatInventory } from '../models/SeatInventory.js';
import { Train } from '../models/Train.js';
import { SEAT_LOCK_STATUS, SEAT_LOCK_TTL_MINUTES, TRAIN_CLASSES } from '../utils/constants.js';

const SEAT_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const seatInventoryService = {
  /**
   * Ensure Coach and Seat documents exist for a given Train based on its coachConfigurations.
   */
  async ensureCoachesAndSeatsForTrain(trainOrId, session = null) {
    const isPopulatedTrain =
      trainOrId &&
      typeof trainOrId === 'object' &&
      !(trainOrId instanceof mongoose.Types.ObjectId) &&
      Array.isArray(trainOrId.coachConfigurations);

    const train = isPopulatedTrain
      ? trainOrId
      : await Train.findById(trainOrId?._id || trainOrId).session(session);

    if (!train) {
      const err = new Error('Train not found for coach/seat provisioning.');
      err.statusCode = 404;
      throw err;
    }

    const existingCoaches = await Coach.find({ trainId: train._id, active: true }).session(session);
    if (existingCoaches.length > 0) {
      const existingSeats = await Seat.find({ trainId: train._id, active: true }).session(session);
      return { coaches: existingCoaches, seats: existingSeats };
    }

    const configs =
      Array.isArray(train.coachConfigurations) && train.coachConfigurations.length > 0
        ? train.coachConfigurations
        : [
            { coachCode: 'FC-1', trainClass: TRAIN_CLASSES.FIRST, seatCount: 32, seatsPerRow: 4 },
            { coachCode: 'SC-1', trainClass: TRAIN_CLASSES.SECOND, seatCount: 56, seatsPerRow: 4 },
            { coachCode: 'TC-1', trainClass: TRAIN_CLASSES.THIRD, seatCount: 80, seatsPerRow: 5 },
          ];

    const createdCoaches = [];
    const seatsToInsert = [];

    for (const cfg of configs) {
      const coachDoc = await Coach.findOneAndUpdate(
        { trainId: train._id, coachCode: cfg.coachCode.toUpperCase() },
        {
          $setOnInsert: {
            trainId: train._id,
            coachCode: cfg.coachCode.toUpperCase(),
            trainClass: cfg.trainClass,
            seatCount: cfg.seatCount,
            seatsPerRow: cfg.seatsPerRow || 4,
            active: true,
          },
        },
        { upsert: true, new: true, session }
      );
      createdCoaches.push(coachDoc);

      const perRow = cfg.seatsPerRow || 4;
      for (let i = 0; i < cfg.seatCount; i++) {
        const rowNum = Math.floor(i / perRow) + 1;
        const colIdx = i % perRow;
        const seatNumber = `${rowNum}${SEAT_LETTERS[colIdx] || colIdx + 1}`;
        const seatType =
          colIdx === 0 || colIdx === perRow - 1 ? 'WINDOW' : perRow >= 5 && colIdx === 2 ? 'MIDDLE' : 'AISLE';
        seatsToInsert.push({
          coachId: coachDoc._id,
          trainId: train._id,
          seatNumber,
          trainClass: cfg.trainClass,
          seatType,
          active: true,
        });
      }
    }

    if (seatsToInsert.length > 0) {
      try {
        await Seat.insertMany(seatsToInsert, { session, ordered: false });
      } catch (err) {
        // Ignore duplicate key errors on concurrent initialization
        if (err.code !== 11000) throw err;
      }
    }

    const allSeats = await Seat.find({ trainId: train._id, active: true }).session(session);
    return { coaches: createdCoaches, seats: allSeats };
  },

  /**
   * Resolve stopOrder numbers for origin and destination stations on a Route.
   */
  resolveSegmentStopOrders(route, originStationId, destinationStationId) {
    const stops = [...(route.stops || [])].sort((a, b) => a.stopOrder - b.stopOrder);
    if (stops.length === 0) {
      return { fromStopOrder: 1, toStopOrder: 2 };
    }

    const origIdStr = String(originStationId);
    const destIdStr = String(destinationStationId);

    let originStop = stops.find((s) => String(s.station?._id || s.station) === origIdStr);
    let destStop = stops.find((s) => String(s.station?._id || s.station) === destIdStr);

    let fromStopOrder = originStop ? originStop.stopOrder : null;
    let toStopOrder = destStop ? destStop.stopOrder : null;

    if (fromStopOrder === null && String(route.originStation?._id || route.originStation) === origIdStr) {
      fromStopOrder = 0;
    }
    if (toStopOrder === null && String(route.destinationStation?._id || route.destinationStation) === destIdStr) {
      toStopOrder = stops[stops.length - 1].stopOrder + 1;
    }

    if (fromStopOrder === null || toStopOrder === null || fromStopOrder >= toStopOrder) {
      return null;
    }

    return {
      fromStopOrder: Math.max(1, fromStopOrder === 0 ? 1 : fromStopOrder),
      toStopOrder: toStopOrder <= 1 ? 2 : toStopOrder,
    };
  },

  /**
   * Compute segment-based seat availability per class for a TrainTrip.
   */
  async getTripAvailability({ trip, route, fromStopOrder = 1, toStopOrder = 2, trainClass = null, session = null }) {
    const now = new Date();
    const { seats } = await this.ensureCoachesAndSeatsForTrain(trip.trainId, session);

    // Find all active locks/bookings that overlap [fromStopOrder, toStopOrder)
    const conflictQuery = {
      tripId: trip._id,
      fromStopOrder: { $lt: toStopOrder },
      toStopOrder: { $gt: fromStopOrder },
      $or: [
        { status: SEAT_LOCK_STATUS.BOOKED },
        { status: SEAT_LOCK_STATUS.LOCKED, lockedUntil: { $gte: now } },
      ],
    };
    if (trainClass) {
      conflictQuery.trainClass = trainClass;
    }

    const conflicts = await SeatInventory.find(conflictQuery).select('seatId trainClass').session(session);
    const occupiedSeatIds = new Set(conflicts.map((c) => String(c.seatId)));

    const classes = trainClass ? [trainClass] : Object.values(TRAIN_CLASSES);
    const byClass = {};

    for (const cls of classes) {
      const classSeats = seats.filter((s) => s.trainClass === cls);
      const available = classSeats.filter((s) => !occupiedSeatIds.has(String(s._id)));
      byClass[cls] = {
        trainClass: cls,
        totalSeats: classSeats.length,
        availableSeats: available.length,
        occupiedSeats: classSeats.length - available.length,
        availableSeatIds: available.map((s) => s._id),
      };
    }

    return byClass;
  },

  /**
   * Lock seats for a journey segment inside a transaction.
   */
  async lockSeatsForBooking({
    trip,
    trainClass,
    fromStopOrder,
    toStopOrder,
    passengers,
    bookingId,
    requestedSeatIds = [],
    session = null,
  }) {
    const now = new Date();
    const lockedUntil = new Date(now.getTime() + SEAT_LOCK_TTL_MINUTES * 60 * 1000);
    const lockToken = crypto.randomBytes(12).toString('hex');

    // Clean up expired locks on this trip
    await SeatInventory.deleteMany(
      { tripId: trip._id, status: SEAT_LOCK_STATUS.LOCKED, lockedUntil: { $lt: now } },
      { session }
    );

    const availability = await this.getTripAvailability({
      trip,
      fromStopOrder,
      toStopOrder,
      trainClass,
      session,
    });

    const classAvail = availability[trainClass];
    if (!classAvail || classAvail.availableSeats < passengers) {
      const err = new Error(
        `Insufficient seats in ${trainClass} class. Requested ${passengers}, available ${classAvail ? classAvail.availableSeats : 0}.`
      );
      err.statusCode = 409;
      throw err;
    }

    let chosenSeatIds = [];
    const availSet = new Set(classAvail.availableSeatIds.map(String));

    if (Array.isArray(requestedSeatIds) && requestedSeatIds.length > 0) {
      if (requestedSeatIds.length !== passengers) {
        const err = new Error(`Expected ${passengers} seat IDs, received ${requestedSeatIds.length}.`);
        err.statusCode = 400;
        throw err;
      }
      for (const sid of requestedSeatIds) {
        if (!availSet.has(String(sid))) {
          const err = new Error(`Requested seat '${sid}' is not available for this segment.`);
          err.statusCode = 409;
          throw err;
        }
      }
      chosenSeatIds = requestedSeatIds;
    } else {
      chosenSeatIds = classAvail.availableSeatIds.slice(0, passengers);
    }

    // Re-check overlap for chosen seats right before inserting (concurrency guard)
    const doubleCheck = await SeatInventory.findOne({
      tripId: trip._id,
      seatId: { $in: chosenSeatIds },
      fromStopOrder: { $lt: toStopOrder },
      toStopOrder: { $gt: fromStopOrder },
      $or: [
        { status: SEAT_LOCK_STATUS.BOOKED },
        { status: SEAT_LOCK_STATUS.LOCKED, lockedUntil: { $gte: now } },
      ],
    }).session(session);

    if (doubleCheck) {
      const err = new Error('Selected seat(s) were just reserved by another passenger. Please retry.');
      err.statusCode = 409;
      throw err;
    }

    const seats = await Seat.find({ _id: { $in: chosenSeatIds } }).session(session);
    const docs = seats.map((seat) => ({
      tripId: trip._id,
      seatId: seat._id,
      coachId: seat.coachId,
      trainClass,
      fromStopOrder,
      toStopOrder,
      status: SEAT_LOCK_STATUS.LOCKED,
      bookingId,
      lockToken,
      lockedUntil,
    }));

    await SeatInventory.insertMany(docs, { session });

    return {
      seatIds: seats.map((s) => s._id),
      seats,
      lockToken,
      lockedUntil,
    };
  },

  /**
   * Confirm locked seats as BOOKED after payment verification.
   */
  async confirmLockedSeats(bookingId, session = null) {
    const now = new Date();
    const locks = await SeatInventory.find({
      bookingId,
      status: SEAT_LOCK_STATUS.LOCKED,
    }).session(session);

    if (locks.length === 0) {
      const existingBooked = await SeatInventory.find({
        bookingId,
        status: SEAT_LOCK_STATUS.BOOKED,
      }).session(session);
      return existingBooked;
    }

    const expired = locks.some((l) => l.lockedUntil && l.lockedUntil < now);
    if (expired) {
      const err = new Error('Seat lock has expired before payment verification. Please create a new booking.');
      err.statusCode = 409;
      throw err;
    }

    await SeatInventory.updateMany(
      { bookingId, status: SEAT_LOCK_STATUS.LOCKED },
      { $set: { status: SEAT_LOCK_STATUS.BOOKED, lockedUntil: null } },
      { session }
    );

    return await SeatInventory.find({ bookingId, status: SEAT_LOCK_STATUS.BOOKED })
      .populate('seatId')
      .populate('coachId')
      .session(session);
  },

  /**
   * Release locked or booked seats (on cancellation or payment failure/expiry).
   */
  async releaseSeatsForBooking(bookingId, session = null) {
    return await SeatInventory.deleteMany({ bookingId }, { session });
  },
};
