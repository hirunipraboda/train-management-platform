import { TrainTrip } from '../models/TrainTrip.js';
import { Route } from '../models/Route.js';
import { Station } from '../models/Station.js';
import { seatInventoryService } from '../services/seatInventoryService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { buildSafeRegex } from '../utils/regex.js';
import mongoose from 'mongoose';

export const getTripAvailability = async (req, res, next) => {
  try {
    const { tripId } = req.params;
    const { from, to, trainClass } = req.query;

    if (!mongoose.isValidObjectId(tripId)) {
      return sendError(res, `Invalid tripId '${tripId}'.`, 400);
    }

    const trip = await TrainTrip.findById(tripId);
    if (!trip) {
      return sendError(res, `TrainTrip not found with ID '${tripId}'.`, 404);
    }

    const route = await Route.findById(trip.routeId);
    let fromStopOrder = 1;
    let toStopOrder = 2;

    if (from && to && route) {
      const fromRx = !mongoose.isValidObjectId(from) ? buildSafeRegex(from, { exact: true }) : null;
      const toRx = !mongoose.isValidObjectId(to) ? buildSafeRegex(to, { exact: true }) : null;
      const [orig, dest] = await Promise.all([
        mongoose.isValidObjectId(from)
          ? Station.findById(from)
          : Station.findOne({ $or: [{ name: fromRx }, { code: String(from).trim().toUpperCase() }] }),
        mongoose.isValidObjectId(to)
          ? Station.findById(to)
          : Station.findOne({ $or: [{ name: toRx }, { code: String(to).trim().toUpperCase() }] }),
      ]);

      if (!orig || !dest) {
        return sendError(res, 'Valid origin and destination stations are required.', 400);
      }

      const segment = seatInventoryService.resolveSegmentStopOrders(route, orig._id, dest._id);
      if (!segment) {
        return sendError(res, 'Selected stations do not form a valid forward segment on this route.', 400);
      }
      fromStopOrder = segment.fromStopOrder;
      toStopOrder = segment.toStopOrder;
    } else if (route && route.stops?.length >= 2) {
      fromStopOrder = route.stops[0].stopOrder;
      toStopOrder = route.stops[route.stops.length - 1].stopOrder;
    }

    const classes = await seatInventoryService.getTripAvailability({
      trip,
      route,
      fromStopOrder,
      toStopOrder,
      trainClass: trainClass ? trainClass.toUpperCase() : null,
    });

    return sendSuccess(res, {
      tripId: trip._id,
      journeyDate: trip.journeyDate,
      tripStatus: trip.tripStatus,
      bookingStatus: trip.bookingStatus,
      fromStopOrder,
      toStopOrder,
      classes,
    });
  } catch (error) {
    next(error);
  }
};
