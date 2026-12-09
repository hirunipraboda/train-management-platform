import mongoose from 'mongoose';
import { TrainTrip } from '../models/TrainTrip.js';
import { Schedule } from '../models/Schedule.js';
import { TRIP_STATUS, TRIP_BOOKING_STATUS, TRAIN_STATUS, WEEKDAYS } from '../utils/constants.js';
import {
  isValidDateString,
  getColomboWeekday,
  combineColomboDateTime,
  parseHHmm,
} from '../utils/timeUtils.js';

/**
 * Pure helper to determine if a recurring Schedule operates on a given YYYY-MM-DD date (Asia/Colombo).
 */
export const doesScheduleOperateOnDate = (schedule, dateStr) => {
  if (!schedule || !isValidDateString(dateStr)) return { operates: false, reason: 'Invalid schedule or date' };
  if (schedule.suspended) return { operates: false, reason: schedule.suspensionReason || 'Schedule is suspended' };

  const targetDate = combineColomboDateTime(dateStr, '12:00');
  if (schedule.effectiveFrom) {
    const fromDt = new Date(schedule.effectiveFrom);
    if (targetDate < new Date(fromDt.setUTCHours(0, 0, 0, 0) - 5.5 * 3600 * 1000)) {
      return { operates: false, reason: 'Before schedule effectiveFrom date' };
    }
  }
  if (schedule.effectiveTo) {
    const toDt = new Date(schedule.effectiveTo);
    if (targetDate > new Date(toDt.setUTCHours(23, 59, 59, 999))) {
      return { operates: false, reason: 'After schedule effectiveTo date' };
    }
  }

  if (Array.isArray(schedule.cancelledDates) && schedule.cancelledDates.includes(dateStr)) {
    return { operates: false, reason: 'Cancelled on this operating date' };
  }

  const exception = Array.isArray(schedule.exceptionDates)
    ? schedule.exceptionDates.find((ex) => ex.date === dateStr)
    : null;
  if (exception && exception.status === TRAIN_STATUS.CANCELLED) {
    return { operates: false, reason: exception.reason || 'Cancelled by schedule exception' };
  }

  const weekday = getColomboWeekday(dateStr);
  const days = (schedule.operatingDays || ['DAILY']).map((d) => String(d).toUpperCase());

  const matchesDay =
    days.includes('DAILY') ||
    days.includes(weekday) ||
    (days.includes('WEEKDAYS') && ['MON', 'TUE', 'WED', 'THU', 'FRI'].includes(weekday)) ||
    (days.includes('WEEKENDS') && ['SAT', 'SUN'].includes(weekday));

  if (!matchesDay) {
    return { operates: false, reason: `Schedule does not operate on ${weekday}` };
  }

  return { operates: true, exception: exception || null };
};

export const tripService = {
  /**
   * Atomically ensure a TrainTrip exists for (schedule, journeyDate) without duplicates.
   */
  async ensureTripForScheduleAndDate(scheduleOrId, journeyDate, { session = null, ignoreOperatingCheck = false } = {}) {
    if (!isValidDateString(journeyDate)) {
      const err = new Error('journeyDate must be in YYYY-MM-DD format.');
      err.statusCode = 400;
      throw err;
    }

    const isPopulatedSchedule =
      scheduleOrId &&
      typeof scheduleOrId === 'object' &&
      !(scheduleOrId instanceof mongoose.Types.ObjectId) &&
      typeof scheduleOrId.departureTime === 'string';

    const schedule = isPopulatedSchedule
      ? scheduleOrId
      : await Schedule.findById(scheduleOrId?._id || scheduleOrId).session(session);

    if (!schedule) {
      const err = new Error(`Schedule not found with ID '${scheduleOrId}'.`);
      err.statusCode = 404;
      throw err;
    }

    const opCheck = doesScheduleOperateOnDate(schedule, journeyDate);
    if (!ignoreOperatingCheck && !opCheck.operates) {
      const err = new Error(`Schedule does not operate on ${journeyDate}: ${opCheck.reason}`);
      err.statusCode = 400;
      throw err;
    }

    const depTime = opCheck.exception?.departureTime || schedule.departureTime;
    const arrTime = opCheck.exception?.arrivalTime || schedule.arrivalTime;
    const depMins = parseHHmm(depTime);
    const arrMins = parseHHmm(arrTime);
    let arrDayOffset = schedule.arrivalDayOffset || 0;
    if (arrDayOffset === 0 && depMins !== null && arrMins !== null && arrMins < depMins) {
      arrDayOffset = 1; // Overnight arrival
    }

    const scheduledDeparture = combineColomboDateTime(journeyDate, depTime, 0);
    const scheduledArrival = combineColomboDateTime(journeyDate, arrTime, arrDayOffset);

    const initialStatus =
      opCheck.exception?.status === TRAIN_STATUS.DELAYED || schedule.status === TRAIN_STATUS.DELAYED
        ? TRIP_STATUS.DELAYED
        : schedule.status === TRAIN_STATUS.CANCELLED
        ? TRIP_STATUS.CANCELLED
        : TRIP_STATUS.SCHEDULED;

    const initialBookingStatus =
      initialStatus === TRIP_STATUS.CANCELLED ? TRIP_BOOKING_STATUS.CLOSED : TRIP_BOOKING_STATUS.OPEN;

    const trip = await TrainTrip.findOneAndUpdate(
      { scheduleId: schedule._id, journeyDate },
      {
        $setOnInsert: {
          journeyDate,
          trainId: schedule.trainId._id || schedule.trainId,
          routeId: schedule.routeId._id || schedule.routeId,
          scheduleId: schedule._id,
          scheduledDeparture,
          scheduledArrival,
          tripStatus: initialStatus,
          bookingStatus: initialBookingStatus,
        },
      },
      {
        upsert: true,
        new: true,
        session,
      }
    );

    return trip;
  },

  async generateTripsForDate(journeyDate) {
    if (!isValidDateString(journeyDate)) {
      const err = new Error('journeyDate must be in YYYY-MM-DD format.');
      err.statusCode = 400;
      throw err;
    }

    const schedules = await Schedule.find({ suspended: { $ne: true } });
    const generated = [];

    for (const sch of schedules) {
      const { operates } = doesScheduleOperateOnDate(sch, journeyDate);
      if (operates) {
        const trip = await this.ensureTripForScheduleAndDate(sch, journeyDate);
        generated.push(trip);
      }
    }

    return generated;
  },

  async getTrips({ journeyDate, routeId, trainId, tripStatus } = {}) {
    const query = {};
    if (journeyDate) query.journeyDate = journeyDate;
    if (routeId && mongoose.isValidObjectId(routeId)) query.routeId = routeId;
    if (trainId && mongoose.isValidObjectId(trainId)) query.trainId = trainId;
    if (tripStatus) query.tripStatus = tripStatus;

    return await TrainTrip.find(query)
      .populate('trainId')
      .populate({
        path: 'routeId',
        populate: [{ path: 'originStation' }, { path: 'destinationStation' }, { path: 'stops.station' }],
      })
      .populate('scheduleId')
      .sort({ scheduledDeparture: 1 });
  },

  async getTripById(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    return await TrainTrip.findById(id)
      .populate('trainId')
      .populate({
        path: 'routeId',
        populate: [{ path: 'originStation' }, { path: 'destinationStation' }, { path: 'stops.station' }],
      })
      .populate('scheduleId');
  },

  async updateTripStatus(id, { tripStatus, bookingStatus, delayMinutes, actualDeparture, actualArrival, cancellationReason, remarks }) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid trip ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }

    const updateFields = {};
    if (tripStatus) {
      if (!Object.values(TRIP_STATUS).includes(tripStatus)) {
        const err = new Error(`Invalid tripStatus '${tripStatus}'.`);
        err.statusCode = 400;
        throw err;
      }
      updateFields.tripStatus = tripStatus;
      if (tripStatus === TRIP_STATUS.CANCELLED && !bookingStatus) {
        updateFields.bookingStatus = TRIP_BOOKING_STATUS.CLOSED;
      }
    }
    if (bookingStatus) {
      if (!Object.values(TRIP_BOOKING_STATUS).includes(bookingStatus)) {
        const err = new Error(`Invalid bookingStatus '${bookingStatus}'.`);
        err.statusCode = 400;
        throw err;
      }
      updateFields.bookingStatus = bookingStatus;
    }
    if (delayMinutes !== undefined) updateFields.delayMinutes = Number(delayMinutes);
    if (actualDeparture !== undefined) updateFields.actualDeparture = actualDeparture ? new Date(actualDeparture) : null;
    if (actualArrival !== undefined) updateFields.actualArrival = actualArrival ? new Date(actualArrival) : null;
    if (cancellationReason !== undefined) updateFields.cancellationReason = cancellationReason;
    if (remarks !== undefined) updateFields.remarks = remarks;

    const updated = await TrainTrip.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    })
      .populate('trainId')
      .populate('routeId')
      .populate('scheduleId');

    if (!updated) {
      const err = new Error(`TrainTrip not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }
    return updated;
  },
};
