import mongoose from 'mongoose';
import User from '../models/User.js';
import { signAuthToken, verifyAuthToken } from '../utils/jwt.js';
import { sendError } from '../utils/apiResponse.js';

export { signAuthToken, verifyAuthToken };

const extractBearerToken = (req) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
};

const resolvePrincipal = async (decoded) => {
  const subjectId = decoded.sub || decoded.id;
  if (subjectId && mongoose.isValidObjectId(subjectId) && mongoose.connection.readyState === 1) {
    const user = await User.findById(subjectId);
    if (!user || user.status === 'SUSPENDED') {
      return null;
    }

    // Strict tokenVersion validation — missing or mismatched tv invalidates the token
    const currentVersion = Number.isInteger(user.tokenVersion) ? user.tokenVersion : 0;
    if (!Number.isInteger(decoded.tv) || decoded.tv !== currentVersion) {
      return null;
    }

    // Reject tokens issued prior to a password change
    if (user.passwordChangedAt && decoded.iat) {
      const changedAtSec = Math.floor(user.passwordChangedAt.getTime() / 1000);
      if (decoded.iat < changedAtSec) {
        return null;
      }
    }

    return user;
  }

  // Support signed service/role tokens (e.g. admin/operator tokens)
  if (decoded.id && decoded.role) {
    return {
      id: decoded.id,
      _id: decoded.id,
      role: decoded.role,
      email: decoded.email || null,
    };
  }

  return null;
};

export const requireAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return sendError(res, 'Authentication required. Please sign in.', 401);
    }

    const decoded = verifyAuthToken(token);
    const principal = await resolvePrincipal(decoded);
    if (!principal) {
      return sendError(res, 'Account not found or session is no longer valid.', 401);
    }

    req.user = principal;
    return next();
  } catch (error) {
    const message =
      error.code === 'TOKEN_EXPIRED'
        ? 'Your session has expired. Please sign in again.'
        : 'Invalid authentication session. Please sign in again.';
    return sendError(res, message, 401);
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = verifyAuthToken(token);
    const principal = await resolvePrincipal(decoded);
    req.user = principal || null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
};

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return sendError(res, 'Authentication required.', 401);
  }
  if (!allowedRoles.includes(req.user.role)) {
    return sendError(res, 'You do not have permission to perform this action.', 403);
  }
  return next();
};

export const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params?.[paramName];
  if (!value || !mongoose.isValidObjectId(value)) {
    return sendError(res, `Invalid identifier for '${paramName}'.`, 400);
  }
  return next();
};
