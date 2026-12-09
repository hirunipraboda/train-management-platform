import { paymentService } from '../services/paymentService.js';
import { bookingService } from '../services/bookingService.js';
import { hasBookingAccess } from './bookingController.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const getPaymentConfig = (req, res, next) => {
  try {
    const config = paymentService.getPaymentConfig();
    return sendSuccess(res, config);
  } catch (error) {
    next(error);
  }
};

export const createPayment = async (req, res, next) => {
  try {
    const { bookingId, demoCardNumber, cardholderName, method } = req.body;
    if (!bookingId) {
      return sendError(res, 'A valid bookingId is required.', 400);
    }

    const booking = await bookingService.getBookingById(bookingId);
    if (!booking) {
      return sendError(res, `Booking not found with ID or reference '${bookingId}'.`, 404);
    }
    if (!hasBookingAccess(booking, req.user)) {
      return sendError(res, 'You do not have permission to pay for this booking.', 403);
    }

    const result = await paymentService.processPayment({
      bookingId: booking._id,
      demoCardNumber,
      cardholderName,
      method,
    });
    return sendSuccess(res, result, 201);
  } catch (error) {
    if (error.statusCode === 402 && error.paymentDetails) {
      return res.status(402).json({
        success: false,
        message: error.message,
        data: {
          payment: error.paymentDetails,
        },
      });
    }
    next(error);
  }
};

export const handlePaymentWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-payment-signature'] || '';
    const result = await paymentService.handleGatewayWebhook({
      payload: req.body,
      signature,
    });
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};

export const getPaymentById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payment = await paymentService.getPaymentById(id);
    if (!payment) {
      return sendError(res, `Payment not found with ID or reference '${id}'`, 404);
    }
    if (!hasBookingAccess(payment.booking, req.user)) {
      return sendError(res, 'You do not have permission to view this payment record.', 403);
    }
    return sendSuccess(res, payment);
  } catch (error) {
    next(error);
  }
};

export const getPaymentByBooking = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const booking = await bookingService.getBookingById(bookingId);
    if (!booking) {
      return sendError(res, `No booking found for '${bookingId}'`, 404);
    }
    if (!hasBookingAccess(booking, req.user)) {
      return sendError(res, 'You do not have permission to view payment records for this booking.', 403);
    }

    const payment = await paymentService.getPaymentByBooking(booking._id);
    if (!payment) {
      return sendError(res, `No payment found for booking '${bookingId}'`, 404);
    }
    return sendSuccess(res, payment);
  } catch (error) {
    next(error);
  }
};
