import { routeService } from '../services/routeService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const getRoutes = async (req, res, next) => {
  try {
    const { active, trainId } = req.query;
    const routes = await routeService.getAllRoutes({ active, trainId });
    return sendSuccess(res, routes, 200, { count: routes.length });
  } catch (error) {
    next(error);
  }
};

export const getRouteById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const route = await routeService.getRouteById(id);
    if (!route) {
      return sendError(res, `Route not found with ID '${id}'`, 404);
    }
    return sendSuccess(res, route);
  } catch (error) {
    next(error);
  }
};

export const createRoute = async (req, res, next) => {
  try {
    const route = await routeService.createRoute(req.body);
    return sendSuccess(res, route, 201);
  } catch (error) {
    next(error);
  }
};

export const updateRoute = async (req, res, next) => {
  try {
    const route = await routeService.updateRoute(req.params.id, req.body);
    return sendSuccess(res, route);
  } catch (error) {
    next(error);
  }
};

export const deactivateRoute = async (req, res, next) => {
  try {
    const route = await routeService.deactivateRoute(req.params.id);
    return sendSuccess(res, route);
  } catch (error) {
    next(error);
  }
};
