import { tripService } from '../services/tripService.js';
import { tripSearchService } from '../services/tripSearchService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const searchTrips = async (req, res, next) => {
  try {
    const { from, to, date, type } = req.query;
    const result = await tripSearchService.searchTrips({ from, to, date, type });
    return sendSuccess(res, result.journeys, 200, result.meta);
  } catch (error) {
    next(error);
  }
};

export const getTrips = async (req, res, next) => {
  try {
    const { journeyDate, routeId, trainId, tripStatus } = req.query;
    const trips = await tripService.getTrips({ journeyDate, routeId, trainId, tripStatus });
    return sendSuccess(res, trips, 200, { count: trips.length });
  } catch (error) {
    next(error);
  }
};

export const getTripById = async (req, res, next) => {
  try {
    const trip = await tripService.getTripById(req.params.id);
    if (!trip) {
      return sendError(res, `Trip not found with ID '${req.params.id}'.`, 404);
    }
    return sendSuccess(res, trip);
  } catch (error) {
    next(error);
  }
};

export const generateTrips = async (req, res, next) => {
  try {
    const journeyDate = req.body.journeyDate || req.query.journeyDate;
    const trips = await tripService.generateTripsForDate(journeyDate);
    return sendSuccess(res, trips, 201, { count: trips.length, journeyDate });
  } catch (error) {
    next(error);
  }
};

export const updateTripStatus = async (req, res, next) => {
  try {
    const trip = await tripService.updateTripStatus(req.params.id, req.body);
    return sendSuccess(res, trip);
  } catch (error) {
    next(error);
  }
};
