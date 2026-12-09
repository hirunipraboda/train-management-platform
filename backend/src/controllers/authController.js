import User, { hashPassword } from '../models/User.js';
import { signAuthToken, PASSENGER_TOKEN_TTL_SECONDS } from '../utils/jwt.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const register = async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const phone = String(req.body.phone || '').trim();

    if (fullName.length < 2) {
      return sendError(res, 'Please enter your full name (at least 2 characters).', 400);
    }
    if (!EMAIL_REGEX.test(email)) {
      return sendError(res, 'Please enter a valid email address.', 400);
    }
    if (password.length < 8) {
      return sendError(res, 'Password must be at least 8 characters long.', 400);
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendError(res, 'An account with this email address already exists.', 409);
    }

    const passwordHash = hashPassword(password);
    const user = await User.create({
      fullName,
      email,
      passwordHash,
      phone,
    });

    const token = signAuthToken(
      {
        sub: user._id.toString(),
        email: user.email,
        role: user.role,
        tv: user.tokenVersion ?? 0,
      },
      PASSENGER_TOKEN_TTL_SECONDS
    );

    return sendSuccess(
      res,
      {
        token,
        user: user.toSafeJSON(),
      },
      201
    );
  } catch (error) {
    if (error.code === 11000) {
      return sendError(res, 'An account with this email address already exists.', 409);
    }
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!EMAIL_REGEX.test(email) || !password) {
      return sendError(res, 'Please enter a valid email address and password.', 400);
    }

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.verifyPassword(password)) {
      return sendError(res, 'Invalid email address or password.', 401);
    }
    if (user.status === 'SUSPENDED') {
      return sendError(res, 'Your account has been suspended. Please contact support.', 403);
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signAuthToken(
      {
        sub: user._id.toString(),
        email: user.email,
        role: user.role,
        tv: user.tokenVersion ?? 0,
      },
      PASSENGER_TOKEN_TTL_SECONDS
    );

    return sendSuccess(res, {
      token,
      user: user.toSafeJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res) => {
  if (!req.user || typeof req.user.toSafeJSON !== 'function') {
    return sendError(res, 'Account not found or session is no longer valid.', 401);
  }
  return sendSuccess(res, {
    user: req.user.toSafeJSON(),
  });
};

export const logout = async (req, res, next) => {
  try {
    if (req.user && req.user._id && typeof req.user.save === 'function') {
      await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
    }
    return sendSuccess(res, {
      message: 'Signed out successfully.',
    });
  } catch (error) {
    return next(error);
  }
};
