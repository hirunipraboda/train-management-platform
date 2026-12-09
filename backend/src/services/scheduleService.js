import mongoose from 'mongoose';
import { Schedule } from '../models/Schedule.js';
import { Route } from '../models/Route.js';
import { Station } from '../models/Station.js';
import { Train } from '../models/Train.js';
import { tripService, doesScheduleOperateOnDate } from './tripService.js';
import { seatInventoryService } from './seatInventoryService.js';
import { fareService } from './fareService.js';
import { TRAIN_CLASSES, TRAIN_STATUS, TRIP_STATUS } from '../utils/constants.js';
import {
  parseHHmm,
  isValidDateString,
  computeDurationMinutes,
  formatDuration,
  combineColomboDateTime,
  formatColomboDateTime,
} from '../utils/timeUtils.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateSchedulePayload = async (data) => {
  const { trainId, routeId, departureTime, arrivalTime, effectiveFrom, effectiveTo } = data;

  if (!mongoose.isValidObjectId(trainId) || !mongoose.isValidObjectId(routeId)) {
    const err = new Error('Valid trainId and routeId ObjectIds are required.');
    err.statusCode = 400;
    throw err;
  }

  const [train, route] = await Promise.all([Train.findById(trainId), Route.findById(routeId)]);
  if (!train) {
    const err = new Error(`Train not found with ID '${trainId}'.`);
    err.statusCode = 404;
    throw err;
  }
  if (!route) {
    const err = new Error(`Route not found with ID '${routeId}'.`);
    err.statusCode = 404;
    throw err;
  }

  if (parseHHmm(departureTime) === null || parseHHmm(arrivalTime) === null) {
    const err = new Error('departureTime and arrivalTime must be valid HH:mm strings.');
    err.statusCode = 400;
    throw err;
  }

  if (effectiveFrom && effectiveTo && new Date(effectiveFrom) > new Date(effectiveTo)) {
    const err = new Error('effectiveFrom cannot be later than effectiveTo.');
    err.statusCode = 400;
    throw err;
  }

  return { train, route };
};

export const scheduleService = {
  async getAllSchedules(filter = {}) {
    if (mongoose.connection.readyState === 1) {
      return await Schedule.find(filter)
        .populate('trainId')
        .populate({
          path: 'routeId',
          populate: [
            { path: 'originStation' },
            { path: 'destinationStation' },
            { path: 'stops.station' },
          ],
        })
        .sort({ departureTime: 1 });
    }
    return [];
  },

  async getScheduleById(id) {
    if (!mongoose.isValidObjectId(id)) return null;
    return await Schedule.findById(id)
      .populate('trainId')
      .populate({
        path: 'routeId',
        populate: [
          { path: 'originStation' },
          { path: 'destinationStation' },
          { path: 'stops.station' },
        ],
      });
  },

  async createSchedule(data) {
    await validateSchedulePayload(data);
    const schedule = new Schedule(data);
    const saved = await schedule.save();
    return await this.getScheduleById(saved._id);
  },

  async updateSchedule(id, updates) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid schedule ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }

    const existing = await Schedule.findById(id);
    if (!existing) {
      const err = new Error(`Schedule not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }

    const merged = {
      trainId: updates.trainId ?? existing.trainId,
      routeId: updates.routeId ?? existing.routeId,
      departureTime: updates.departureTime ?? existing.departureTime,
      arrivalTime: updates.arrivalTime ?? existing.arrivalTime,
      effectiveFrom: updates.effectiveFrom ?? existing.effectiveFrom,
      effectiveTo: updates.effectiveTo ?? existing.effectiveTo,
    };
    await validateSchedulePayload(merged);

    await Schedule.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    return await this.getScheduleById(id);
  },

  async suspendSchedule(id, suspended = true, suspensionReason = '') {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid schedule ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }
    const updated = await Schedule.findByIdAndUpdate(
      id,
      { suspended: Boolean(suspended), suspensionReason: suspensionReason || '' },
      { new: true }
    );
    if (!updated) {
      const err = new Error(`Schedule not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }
    return await this.getScheduleById(id);
  },

  async addScheduleException(id, { date, status = TRAIN_STATUS.CANCELLED, departureTime = '', arrivalTime = '', reason = '' }) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid schedule ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }
    if (!isValidDateString(date)) {
      const err = new Error('Exception date must be in YYYY-MM-DD format.');
      err.statusCode = 400;
      throw err;
    }
    const schedule = await Schedule.findById(id);
    if (!schedule) {
      const err = new Error(`Schedule not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }

    schedule.exceptionDates = (schedule.exceptionDates || []).filter((ex) => ex.date !== date);
    schedule.exceptionDates.push({ date, status, departureTime, arrivalTime, reason });

    if (status === TRAIN_STATUS.CANCELLED && !schedule.cancelledDates.includes(date)) {
      schedule.cancelledDates.push(date);
    }

    await schedule.save();
    return await this.getScheduleById(id);
  },

  /**
   * DB-indexed, date-based, segment-aware journey search with overnight, availability & fare enrichment.
   */
  async searchSchedules({
    from,
    to,
    date = null,
    trainType = null,
    passengers = 1,
    trainClass = null,
    sortBy = 'departureTime',
  }) {
    if (!from || !to) {
      const err = new Error('Both departure station (from) and destination station (to) are required.');
      err.statusCode = 400;
      throw err;
    }

    if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
      const err = new Error('Departure and destination stations cannot be the same.');
      err.statusCode = 400;
      throw err;
    }

    if (date && !isValidDateString(date)) {
      const err = new Error('date must be in YYYY-MM-DD format.');
      err.statusCode = 400;
      throw err;
    }

    if (mongoose.connection.readyState !== 1) {
      return [];
    }

    // 1. Resolve origin & destination stations
    const originRegex = new RegExp(`^${escapeRegex(from.trim())}$`, 'i');
    const destRegex = new RegExp(`^${escapeRegex(to.trim())}$`, 'i');

    const [originStation, destStation] = await Promise.all([
      Station.findOne({ active: true, $or: [{ name: originRegex }, { code: originRegex }] }),
      Station.findOne({ active: true, $or: [{ name: destRegex }, { code: destRegex }] }),
    ]);

    if (!originStation || !destStation) {
      return [];
    }

    // 2. Indexed Route query (only routes touching both stations)
    const candidateRoutes = await Route.find({
      active: true,
      $or: [
        { originStation: originStation._id, destinationStation: destStation._id },
        { originStation: originStation._id, 'stops.station': destStation._id },
        { 'stops.station': originStation._id, destinationStation: destStation._id },
        { 'stops.station': { $all: [originStation._id, destStation._id] } },
      ],
    })
      .populate('originStation')
      .populate('destinationStation')
      .populate('stops.station');

    // Filter to routes where origin strictly precedes destination
    const routeSegmentMap = new Map();
    for (const route of candidateRoutes) {
      const segment = seatInventoryService.resolveSegmentStopOrders(route, originStation._id, destStation._id);
      if (segment) {
        routeSegmentMap.set(route._id.toString(), { route, segment });
      }
    }

    if (routeSegmentMap.size === 0) {
      return [];
    }

    // 3. Indexed Schedule query
    const scheduleQuery = {
      routeId: { $in: Array.from(routeSegmentMap.keys()) },
      suspended: { $ne: true },
    };

    if (trainType) {
      const matchingTrains = await Train.find({
        active: true,
        trainType: new RegExp(`^${escapeRegex(trainType.trim())}$`, 'i'),
      }).select('_id');
      if (matchingTrains.length === 0) return [];
      scheduleQuery.trainId = { $in: matchingTrains.map((t) => t._id) };
    }

    const schedules = await Schedule.find(scheduleQuery).populate('trainId');

    const numPassengers = Math.max(1, Number(passengers) || 1);
    const preferredClass = trainClass ? trainClass.toUpperCase() : null;

    // 4. Precompute fares for each class for this origin -> destination pair
    const faresByClass = {};
    for (const cls of Object.values(TRAIN_CLASSES)) {
      try {
        const calc = await fareService.calculateFare({
          origin: originStation.name,
          destination: destStation.name,
          trainClass: cls,
          passengers: numPassengers,
        });
        faresByClass[cls] = {
          perPassenger: calc.farePerPassenger,
          totalForPassengers: calc.totalFare,
          currency: 'LKR',
        };
      } catch {
        faresByClass[cls] = null;
      }
    }

    // 5. Enrich each matching schedule
    const results = [];
    for (const sch of schedules) {
      if (!sch.trainId || sch.trainId.active === false) continue;

      const entry = routeSegmentMap.get(sch.routeId.toString());
      if (!entry) continue;
      const { route, segment } = entry;

      let opCheck = { operates: true, exception: null };
      let trip = null;

      if (date) {
        opCheck = doesScheduleOperateOnDate(sch, date);
        if (!opCheck.operates) continue;

        trip = await tripService.ensureTripForScheduleAndDate(sch, date);
      }

      // Segment departure & arrival times (supporting intermediate stops & overnight)
      const sortedStops = [...(route.stops || [])].sort((a, b) => a.stopOrder - b.stopOrder);
      const originStop = sortedStops.find((s) => String(s.station?._id || s.station) === String(originStation._id));
      const destStop = sortedStops.find((s) => String(s.station?._id || s.station) === String(destStation._id));

      const segDepTime =
        opCheck.exception?.departureTime ||
        originStop?.departureTime ||
        originStop?.arrivalTime ||
        sch.departureTime;

      const segArrTime =
        opCheck.exception?.arrivalTime ||
        destStop?.arrivalTime ||
        destStop?.departureTime ||
        sch.arrivalTime;

      const depDayOffset = originStop?.dayOffset ?? 0;
      const arrDayOffset = destStop?.dayOffset ?? (parseHHmm(segArrTime) < parseHHmm(segDepTime) ? depDayOffset + 1 : depDayOffset);
      const durationMinutes = computeDurationMinutes(segDepTime, segArrTime, depDayOffset, arrDayOffset);
      const durationFormatted = durationMinutes !== null ? formatDuration(durationMinutes) : route.duration;
      const isOvernight = arrDayOffset > depDayOffset;

      const intermediateStations = sortedStops
        .filter((s) => s.stopOrder >= segment.fromStopOrder && s.stopOrder <= segment.toStopOrder)
        .map((s) => ({
          stationId: s.station?._id || s.station,
          name: s.station?.name || '',
          code: s.station?.code || '',
          stopOrder: s.stopOrder,
          arrivalTime: s.arrivalTime,
          departureTime: s.departureTime,
          dayOffset: s.dayOffset || 0,
          distanceFromOrigin: s.distanceFromOrigin || 0,
        }));

      // Seat availability (trip-level if date given, otherwise train coach capacity)
      let seatAvailability = {};
      if (trip) {
        const avail = await seatInventoryService.getTripAvailability({
          trip,
          route,
          fromStopOrder: segment.fromStopOrder,
          toStopOrder: segment.toStopOrder,
        });
        for (const cls of Object.keys(avail)) {
          seatAvailability[cls] = {
            totalSeats: avail[cls].totalSeats,
            availableSeats: avail[cls].availableSeats,
          };
        }
      } else {
        const { seats } = await seatInventoryService.ensureCoachesAndSeatsForTrain(sch.trainId);
        for (const cls of Object.values(TRAIN_CLASSES)) {
          const count = seats.filter((s) => s.trainClass === cls).length;
          seatAvailability[cls] = { totalSeats: count, availableSeats: count };
        }
      }

      const availableClasses = Object.keys(seatAvailability).filter(
        (cls) => seatAvailability[cls].availableSeats >= numPassengers
      );

      if (preferredClass && seatAvailability[preferredClass]?.availableSeats < numPassengers) {
        continue;
      }

      const operationalStatus = trip ? trip.tripStatus : opCheck.exception?.status || sch.status;
      const departureDateTime = date ? formatColomboDateTime(combineColomboDateTime(date, segDepTime, depDayOffset)) : null;
      const arrivalDateTime = date ? formatColomboDateTime(combineColomboDateTime(date, segArrTime, arrDayOffset)) : null;

      results.push({
        // Backward-compatible Schedule fields expected by existing frontend
        _id: sch._id,
        trainId: sch.trainId,
        routeId: route,
        departureTime: segDepTime,
        arrivalTime: segArrTime,
        operatingDays: sch.operatingDays,
        status: operationalStatus === TRIP_STATUS.SCHEDULED ? sch.status : operationalStatus,

        // Enriched journey fields
        tripId: trip?._id || null,
        journeyDate: date || null,
        trainNumber: sch.trainId.trainNumber,
        trainName: sch.trainId.trainName,
        trainType: sch.trainId.trainType,
        duration: durationFormatted,
        durationMinutes,
        isOvernight,
        departureDateTime,
        arrivalDateTime,
        intermediateStations,
        availableClasses,
        seatAvailability,
        fares: faresByClass,
        operationalStatus,
        bookingStatus: trip?.bookingStatus || 'OPEN',
        delayMinutes: trip?.delayMinutes || 0,
      });
    }

    // 6. Sort results
    results.sort((a, b) => {
      if (sortBy === 'duration') {
        return (a.durationMinutes ?? 9999) - (b.durationMinutes ?? 9999);
      }
      return (a.departureTime || '').localeCompare(b.departureTime || '');
    });

    return results;
  },
};
