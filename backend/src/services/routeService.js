import mongoose from 'mongoose';
import { Route } from '../models/Route.js';
import { Station } from '../models/Station.js';
import { Train } from '../models/Train.js';
import { parseHHmm, computeDurationMinutes, formatDuration } from '../utils/timeUtils.js';

const validateRouteData = async (data) => {
  const { trainId, originStation, destinationStation, stops = [], distance, duration } = data;

  if (!mongoose.isValidObjectId(trainId)) {
    const err = new Error('A valid trainId is required.');
    err.statusCode = 400;
    throw err;
  }
  if (!mongoose.isValidObjectId(originStation) || !mongoose.isValidObjectId(destinationStation)) {
    const err = new Error('Valid originStation and destinationStation ObjectIds are required.');
    err.statusCode = 400;
    throw err;
  }
  if (String(originStation) === String(destinationStation)) {
    const err = new Error('Origin station and destination station cannot be the same.');
    err.statusCode = 400;
    throw err;
  }

  const [train, origin, dest] = await Promise.all([
    Train.findById(trainId),
    Station.findById(originStation),
    Station.findById(destinationStation),
  ]);

  if (!train) {
    const err = new Error(`Train not found with ID '${trainId}'.`);
    err.statusCode = 404;
    throw err;
  }
  if (!origin || !dest) {
    const err = new Error('Origin or destination station was not found.');
    err.statusCode = 404;
    throw err;
  }

  // Validate stop sequence
  const sortedStops = [...stops].sort((a, b) => a.stopOrder - b.stopOrder);
  const seenStations = new Set();
  let prevOrder = 0;
  let prevDistance = -1;

  const stationIds = sortedStops.map((s) => s.station).filter((id) => mongoose.isValidObjectId(id));
  if (stationIds.length !== sortedStops.length) {
    const err = new Error('Every route stop must reference a valid station ObjectId.');
    err.statusCode = 400;
    throw err;
  }

  const existingStations = await Station.find({ _id: { $in: stationIds } }).select('_id');
  const validStationSet = new Set(existingStations.map((s) => s._id.toString()));

  for (const stop of sortedStops) {
    const stId = String(stop.station);
    if (!validStationSet.has(stId)) {
      const err = new Error(`Stop station '${stId}' does not exist.`);
      err.statusCode = 404;
      throw err;
    }
    if (seenStations.has(stId)) {
      const err = new Error(`Duplicate station '${stId}' found in route stops.`);
      err.statusCode = 400;
      throw err;
    }
    seenStations.add(stId);

    if (typeof stop.stopOrder !== 'number' || stop.stopOrder <= prevOrder) {
      const err = new Error('Stop orders must be strictly increasing positive numbers.');
      err.statusCode = 400;
      throw err;
    }
    prevOrder = stop.stopOrder;

    const dist = stop.distanceFromOrigin ?? 0;
    if (dist < prevDistance) {
      const err = new Error('Stop distanceFromOrigin must be non-decreasing along the route.');
      err.statusCode = 400;
      throw err;
    }
    prevDistance = dist;

    if (stop.arrivalTime && parseHHmm(stop.arrivalTime) === null) {
      const err = new Error(`Invalid stop arrivalTime '${stop.arrivalTime}'. Expected HH:mm.`);
      err.statusCode = 400;
      throw err;
    }
    if (stop.departureTime && parseHHmm(stop.departureTime) === null) {
      const err = new Error(`Invalid stop departureTime '${stop.departureTime}'. Expected HH:mm.`);
      err.statusCode = 400;
      throw err;
    }
  }

  let computedDistance = distance;
  if ((computedDistance === undefined || computedDistance === null) && sortedStops.length > 0) {
    computedDistance = sortedStops[sortedStops.length - 1].distanceFromOrigin || 0;
  }

  let computedDurationMinutes = data.durationMinutes ?? null;
  let computedDuration = duration;

  if (sortedStops.length >= 2) {
    const first = sortedStops[0];
    const last = sortedStops[sortedStops.length - 1];
    const startT = first.departureTime || first.arrivalTime;
    const endT = last.arrivalTime || last.departureTime;
    if (startT && endT) {
      const mins = computeDurationMinutes(
        startT,
        endT,
        first.dayOffset || 0,
        last.dayOffset !== undefined ? last.dayOffset : null
      );
      if (mins !== null && mins >= 0) {
        if (computedDurationMinutes === null) computedDurationMinutes = mins;
        if (!computedDuration) computedDuration = formatDuration(mins);
      }
    }
  }

  return {
    ...data,
    stops: sortedStops,
    distance: computedDistance ?? 0,
    duration: computedDuration || '0h 0m',
    durationMinutes: computedDurationMinutes,
  };
};

export const routeService = {
  async getAllRoutes({ active, trainId } = {}) {
    if (mongoose.connection.readyState !== 1) return [];

    const query = {};
    if (active === 'false' || active === false) {
      query.active = false;
    } else if (active !== 'all') {
      query.active = true;
    }
    if (trainId && mongoose.isValidObjectId(trainId)) {
      query.trainId = trainId;
    }

    return await Route.find(query)
      .populate('trainId')
      .populate('originStation')
      .populate('destinationStation')
      .populate('stops.station');
  },

  async getRouteById(id) {
    if (mongoose.connection.readyState === 1 && mongoose.isValidObjectId(id)) {
      return await Route.findById(id)
        .populate('trainId')
        .populate('originStation')
        .populate('destinationStation')
        .populate('stops.station');
    }
    return null;
  },

  async createRoute(data) {
    const validated = await validateRouteData(data);
    const route = new Route(validated);
    const saved = await route.save();
    return await this.getRouteById(saved._id);
  },

  async updateRoute(id, updates) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid route ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }

    const existing = await Route.findById(id);
    if (!existing) {
      const err = new Error(`Route not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }

    const merged = {
      trainId: updates.trainId ?? existing.trainId,
      originStation: updates.originStation ?? existing.originStation,
      destinationStation: updates.destinationStation ?? existing.destinationStation,
      stops: updates.stops ?? existing.stops,
      distance: updates.distance ?? existing.distance,
      duration: updates.duration ?? existing.duration,
      durationMinutes: updates.durationMinutes ?? existing.durationMinutes,
      routeCode: updates.routeCode ?? existing.routeCode,
      routeName: updates.routeName ?? existing.routeName,
      active: updates.active ?? existing.active,
    };

    const validated = await validateRouteData(merged);
    await Route.findByIdAndUpdate(id, validated, { new: true, runValidators: true });
    return await this.getRouteById(id);
  },

  async deactivateRoute(id) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid route ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }
    const route = await Route.findByIdAndUpdate(id, { active: false }, { new: true });
    if (!route) {
      const err = new Error(`Route not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }
    return route;
  },
};
