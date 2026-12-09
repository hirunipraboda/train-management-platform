import crypto from 'crypto';
import mongoose from 'mongoose';
import { Payment } from '../models/Payment.js';
import { Booking } from '../models/Booking.js';
import { Ticket } from '../models/Ticket.js';
import { seatInventoryService } from './seatInventoryService.js';
import { runInTransaction } from '../utils/transactionHelper.js';
import { getTicketQrSecret } from '../config/secrets.js';
import {
  getPaymentMode,
  getPaymentGatewayConfig,
  getPublicPaymentConfig,
} from '../config/paymentConfig.js';
import { PAYMENT_STATUS, BOOKING_STATUS, PAYMENT_METHODS } from '../utils/constants.js';

const generatePaymentReference = async (session = null, prefix = 'PAY') => {
  const currentYear = new Date().getFullYear();
  let unique = false;
  let reference = '';
  while (!unique) {
    const randomSixDigits = Math.floor(100000 + Math.random() * 900000);
    reference = `${prefix}-${currentYear}-${randomSixDigits}`;
    const existing = await Payment.findOne({ paymentReference: reference }).session(session);
    if (!existing) {
      unique = true;
    }
  }
  return reference;
};

const generateTicketNumber = async (session = null) => {
  const currentYear = new Date().getFullYear();
  let unique = false;
  let ticketNumber = '';
  while (!unique) {
    const randomSixDigits = Math.floor(100000 + Math.random() * 900000);
    ticketNumber = `TKT-${currentYear}-${randomSixDigits}`;
    const existing = await Ticket.findOne({ ticketNumber }).session(session);
    if (!existing) {
      unique = true;
    }
  }
  return ticketNumber;
};

const signTicketQr = (ticketNumber, bookingReference, tripId, isDemo = false) => {
  const secret = getTicketQrSecret();
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`${ticketNumber}:${bookingReference}:${tripId}`)
    .digest('hex')
    .slice(0, 16);
  return JSON.stringify({
    ticketNumber,
    bookingReference,
    tripId: String(tripId),
    isDemo: Boolean(isDemo),
    sig,
  });
};

export const verifyTicketQr = (qrPayload) => {
  try {
    const parsed = typeof qrPayload === 'string' ? JSON.parse(qrPayload) : qrPayload;
    if (!parsed?.ticketNumber || !parsed?.bookingReference || !parsed?.tripId || !parsed?.sig) {
      return false;
    }
    const secret = getTicketQrSecret();
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${parsed.ticketNumber}:${parsed.bookingReference}:${parsed.tripId}`)
      .digest('hex')
      .slice(0, 16);

    const a = Buffer.from(String(parsed.sig), 'utf8');
    const b = Buffer.from(expected, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
};

export const verifyWebhookSignature = (rawPayload, signatureHeader, secret) => {
  if (!rawPayload || !signatureHeader || !secret) {
    return false;
  }
  const bodyString = typeof rawPayload === 'string' ? rawPayload : JSON.stringify(rawPayload);
  const expected = crypto
    .createHmac('sha256', secret)
    .update(bodyString)
    .digest('hex');

  const actual = String(signatureHeader).trim().replace(/^sha256=/i, '');
  const a = Buffer.from(actual, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const issueTicketsForBooking = async ({ booking, confirmedInventory, isDemo, session }) => {
  // Prevent duplicate ticket generation
  const existingTickets = await Ticket.find({ bookingId: booking._id }).session(session);
  if (existingTickets.length > 0) {
    return existingTickets;
  }

  const tickets = [];
  for (let i = 0; i < booking.passengers; i++) {
    const inv = confirmedInventory[i];
    const passengerName =
      booking.passengerDetails?.[i]?.name ||
      booking.passengerDetails?.[0]?.name ||
      `Passenger ${i + 1}`;
    const ticketNumber = await generateTicketNumber(session);
    const coachCode = inv?.coachId?.coachCode || 'AUTO';
    const seatNumber = inv?.seatId?.seatNumber || `S${i + 1}`;

    const ticketDoc = new Ticket({
      ticketNumber,
      bookingId: booking._id,
      tripId: booking.tripId || booking.schedule,
      passengerName,
      coachCode,
      seatNumber,
      trainClass: booking.trainClass,
      originStation: booking.originStation,
      destinationStation: booking.destinationStation,
      journeyDate: booking.travelDate,
      departureTime: booking.departureTime || '',
      arrivalTime: booking.arrivalTime || '',
      qrPayload: signTicketQr(
        ticketNumber,
        booking.bookingReference,
        booking.tripId || booking.schedule,
        isDemo
      ),
      isDemo: Boolean(isDemo),
      status: 'ACTIVE',
    });

    await ticketDoc.save({ session });
    tickets.push(ticketDoc);
  }
  return tickets;
};

export const paymentService = {
  getPaymentConfig() {
    return getPublicPaymentConfig();
  },

  async processPayment({
    bookingId,
    demoCardNumber = '4242 4242 4242 4242',
    cardholderName = 'Demo Passenger',
    method = PAYMENT_METHODS.DEMO_CARD,
  }) {
    if (mongoose.connection.readyState !== 1) {
      const err = new Error('Database is not connected');
      err.statusCode = 503;
      throw err;
    }

    if (!bookingId) {
      const err = new Error('A valid bookingId is required.');
      err.statusCode = 400;
      throw err;
    }

    const paymentMode = getPaymentMode();

    // ==================== PRODUCTION MODE GUARD ====================
    if (paymentMode === 'production') {
      const gateway = getPaymentGatewayConfig();
      if (!gateway.isConfigured) {
        const err = new Error(
          'Online payment processing is unavailable in production mode: no verified payment gateway is configured. Simulated card payments are disabled.'
        );
        err.statusCode = 503;
        throw err;
      }

      // Even when a gateway is configured, direct simulated card approval is strictly forbidden
      const err = new Error(
        'Direct simulated card confirmation is disabled in production mode. Payment confirmation requires a signed server-to-server gateway webhook.'
      );
      err.statusCode = 400;
      throw err;
    }

    // ==================== DEMO MODE (EXPLICITLY LABELED) ====================
    const txResult = await runInTransaction(async (session) => {
      let booking = null;
      if (mongoose.isValidObjectId(bookingId)) {
        booking = await Booking.findById(bookingId).session(session);
      }
      if (!booking) {
        booking = await Booking.findOne({
          bookingReference: String(bookingId).toUpperCase().trim(),
        }).session(session);
      }

      if (!booking) {
        const err = new Error(`Booking not found with ID or reference '${bookingId}'.`);
        err.statusCode = 404;
        throw err;
      }

      // Duplicate Payment & Cancelled Safeguards
      if (
        booking.bookingStatus === BOOKING_STATUS.CONFIRMED ||
        booking.paymentStatus === PAYMENT_STATUS.PAID
      ) {
        const err = new Error('Booking has already been paid.');
        err.statusCode = 400;
        throw err;
      }
      if (booking.bookingStatus === BOOKING_STATUS.CANCELLED) {
        const err = new Error('Cannot process payment for a cancelled booking.');
        err.statusCode = 400;
        throw err;
      }

      const amountToPay = booking.totalAmount;
      const cleanCard = String(demoCardNumber || '').replace(/\s+/g, '');
      const cardLastFour = cleanCard.length >= 4 ? cleanCard.slice(-4) : '4242';
      const isSimulatedFailure = cleanCard.endsWith('0002');
      const paymentReference = await generatePaymentReference(session, 'DEMO-PAY');

      if (isSimulatedFailure) {
        const failedPayment = new Payment({
          booking: booking._id,
          paymentReference,
          amount: amountToPay,
          currency: booking.currency || 'LKR',
          method: PAYMENT_METHODS.DEMO_CARD,
          isDemo: true,
          paymentMode: 'demo',
          provider: 'DEMO_SANDBOX',
          status: PAYMENT_STATUS.FAILED,
          transactionReference: `DEMO-DECLINE-${Date.now()}`,
          cardLastFour,
          cardholderName: cardholderName || 'Demo Passenger',
          paidAt: null,
          verifiedAt: null,
        });

        await failedPayment.save({ session });
        booking.paymentStatus = PAYMENT_STATUS.FAILED;
        await booking.save({ session });

        // Return instead of throwing inside runInTransaction so the FAILED payment
        // record and booking.paymentStatus = 'FAILED' commit atomically rather than rolling back.
        return {
          declined: true,
          payment: failedPayment,
        };
      }

      // Confirm locked seats before marking booking CONFIRMED
      const confirmedInventory = await seatInventoryService.confirmLockedSeats(
        booking._id,
        session
      );

      const now = new Date();
      const successfulPayment = new Payment({
        booking: booking._id,
        paymentReference,
        amount: amountToPay,
        currency: booking.currency || 'LKR',
        method: method || PAYMENT_METHODS.DEMO_CARD,
        isDemo: true,
        paymentMode: 'demo',
        provider: 'DEMO_SANDBOX',
        status: PAYMENT_STATUS.PAID,
        transactionReference: `DEMO-TXN-${crypto.randomBytes(5).toString('hex').toUpperCase()}`,
        cardLastFour,
        cardholderName: cardholderName || 'Demo Passenger',
        paidAt: now,
        verifiedAt: now,
      });

      const savedPayment = await successfulPayment.save({ session });

      booking.bookingStatus = BOOKING_STATUS.CONFIRMED;
      booking.paymentStatus = PAYMENT_STATUS.PAID;
      booking.paymentId = savedPayment._id;
      const updatedBooking = await booking.save({ session });

      const tickets = await issueTicketsForBooking({
        booking,
        confirmedInventory,
        isDemo: true,
        session,
      });

      return {
        payment: savedPayment,
        booking: updatedBooking,
        tickets,
        isDemo: true,
        paymentMode: 'demo',
        message:
          'Demo payment confirmed (simulated transaction — no real money charged). Demonstration tickets issued.',
      };
    });

    if (txResult?.declined) {
      const err = new Error(
        'Demo payment declined (simulated test card ending in 0002). No real money was charged.'
      );
      err.statusCode = 402;
      err.paymentDetails = txResult.payment;
      throw err;
    }

    return txResult;
  },

  /**
   * Gateway-ready server-to-server webhook verification handler.
   * Requires configured PAYMENT_GATEWAY_PROVIDER + PAYMENT_GATEWAY_WEBHOOK_SECRET and valid HMAC signature.
   */
  async handleGatewayWebhook({ payload, signature }) {
    if (mongoose.connection.readyState !== 1) {
      const err = new Error('Database is not connected');
      err.statusCode = 503;
      throw err;
    }

    const gateway = getPaymentGatewayConfig();
    if (!gateway.isConfigured) {
      const err = new Error('Payment gateway webhook is not configured.');
      err.statusCode = 503;
      throw err;
    }

    if (!verifyWebhookSignature(payload, signature, gateway.webhookSecret)) {
      const err = new Error('Invalid payment gateway webhook signature.');
      err.statusCode = 401;
      throw err;
    }

    const { eventId, bookingReference, transactionReference, amount, currency, status } =
      payload || {};

    if (!eventId || !bookingReference || !transactionReference || amount === undefined || !currency) {
      const err = new Error(
        'Webhook payload must include eventId, bookingReference, transactionReference, amount, and currency.'
      );
      err.statusCode = 400;
      throw err;
    }

    // Idempotency: duplicate webhook delivery returns cleanly without re-processing
    const existingByEvent = await Payment.findOne({ webhookEventId: String(eventId).trim() });
    if (existingByEvent) {
      return {
        duplicate: true,
        payment: existingByEvent,
        message: 'Webhook event already processed.',
      };
    }

    return await runInTransaction(async (session) => {
      const booking = await Booking.findOne({
        bookingReference: String(bookingReference).toUpperCase().trim(),
      }).session(session);

      if (!booking) {
        const err = new Error(`Booking not found for reference '${bookingReference}'.`);
        err.statusCode = 404;
        throw err;
      }

      if (
        booking.bookingStatus === BOOKING_STATUS.CONFIRMED ||
        booking.paymentStatus === PAYMENT_STATUS.PAID
      ) {
        const err = new Error('Booking has already been paid.');
        err.statusCode = 409;
        throw err;
      }

      if (booking.bookingStatus === BOOKING_STATUS.CANCELLED) {
        const err = new Error('Cannot apply payment webhook to a cancelled booking.');
        err.statusCode = 400;
        throw err;
      }

      // Strict amount & currency verification against authoritative MongoDB booking
      const expectedAmount = Number(booking.totalAmount);
      const receivedAmount = Number(amount);
      if (!Number.isFinite(receivedAmount) || Math.abs(receivedAmount - expectedAmount) > 0.01) {
        const err = new Error(
          `Payment amount mismatch: expected ${expectedAmount}, received ${amount}.`
        );
        err.statusCode = 400;
        throw err;
      }

      const expectedCurrency = String(booking.currency || 'LKR').toUpperCase();
      if (String(currency).toUpperCase() !== expectedCurrency) {
        const err = new Error(
          `Payment currency mismatch: expected ${expectedCurrency}, received ${currency}.`
        );
        err.statusCode = 400;
        throw err;
      }

      const normalizedStatus = String(status || '').toUpperCase();
      const paymentReference = await generatePaymentReference(session, 'PAY');

      if (normalizedStatus !== PAYMENT_STATUS.PAID) {
        const failedStatus =
          normalizedStatus === PAYMENT_STATUS.CANCELLED
            ? PAYMENT_STATUS.CANCELLED
            : PAYMENT_STATUS.FAILED;

        const record = await Payment.create(
          [
            {
              booking: booking._id,
              paymentReference,
              amount: receivedAmount,
              currency: expectedCurrency,
              method: PAYMENT_METHODS.CREDIT_DEBIT_CARD,
              isDemo: false,
              paymentMode: 'production',
              provider: gateway.provider,
              webhookEventId: String(eventId).trim(),
              status: failedStatus,
              transactionReference: String(transactionReference).trim(),
              paidAt: null,
              verifiedAt: null,
            },
          ],
          { session }
        );

        booking.paymentStatus = failedStatus;
        await booking.save({ session });

        return {
          duplicate: false,
          verified: false,
          payment: record[0],
          booking,
          tickets: [],
          message: `Gateway reported payment status ${failedStatus}; booking remains unconfirmed.`,
        };
      }

      const confirmedInventory = await seatInventoryService.confirmLockedSeats(
        booking._id,
        session
      );

      const now = new Date();
      const savedPaymentArr = await Payment.create(
        [
          {
            booking: booking._id,
            paymentReference,
            amount: receivedAmount,
            currency: expectedCurrency,
            method: PAYMENT_METHODS.CREDIT_DEBIT_CARD,
            isDemo: false,
            paymentMode: 'production',
            provider: gateway.provider,
            webhookEventId: String(eventId).trim(),
            status: PAYMENT_STATUS.PAID,
            transactionReference: String(transactionReference).trim(),
            paidAt: now,
            verifiedAt: now,
          },
        ],
        { session }
      );
      const savedPayment = savedPaymentArr[0];

      booking.bookingStatus = BOOKING_STATUS.CONFIRMED;
      booking.paymentStatus = PAYMENT_STATUS.PAID;
      booking.paymentId = savedPayment._id;
      const updatedBooking = await booking.save({ session });

      const tickets = await issueTicketsForBooking({
        booking,
        confirmedInventory,
        isDemo: false,
        session,
      });

      return {
        duplicate: false,
        verified: true,
        payment: savedPayment,
        booking: updatedBooking,
        tickets,
        message: 'Gateway payment verified and tickets issued.',
      };
    });
  },

  async getPaymentById(id) {
    if (mongoose.connection.readyState !== 1) {
      const err = new Error('Database is not connected');
      err.statusCode = 503;
      throw err;
    }

    let payment = null;
    if (mongoose.isValidObjectId(id)) {
      payment = await Payment.findById(id).select('-cardholderName').populate('booking');
    }
    if (!payment) {
      payment = await Payment.findOne({ paymentReference: String(id).toUpperCase().trim() })
        .select('-cardholderName')
        .populate('booking');
    }
    return payment;
  },

  async getPaymentByBooking(bookingId) {
    if (mongoose.connection.readyState !== 1) {
      const err = new Error('Database is not connected');
      err.statusCode = 503;
      throw err;
    }

    let targetBookingId = bookingId;
    if (!mongoose.isValidObjectId(bookingId)) {
      const booking = await Booking.findOne({
        bookingReference: String(bookingId).toUpperCase().trim(),
      });
      if (!booking) return null;
      targetBookingId = booking._id;
    }

    return await Payment.findOne({ booking: targetBookingId })
      .select('-cardholderName')
      .sort({ createdAt: -1 })
      .populate('booking');
  },
};
