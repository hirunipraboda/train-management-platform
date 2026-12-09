import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { Station } from '../src/models/Station.js';
import { Train } from '../src/models/Train.js';
import { Route } from '../src/models/Route.js';
import { Schedule } from '../src/models/Schedule.js';
import { Fare } from '../src/models/Fare.js';
import { TrainTrip } from '../src/models/TrainTrip.js';
import { Coach } from '../src/models/Coach.js';
import { Seat } from '../src/models/Seat.js';
import { SeatInventory } from '../src/models/SeatInventory.js';
import { Payment } from '../src/models/Payment.js';
import { Ticket } from '../src/models/Ticket.js';
import { Booking } from '../src/models/Booking.js';
import { verifyTicketQr } from '../src/services/paymentService.js';
import { TRAIN_CLASSES, PASSENGER_TYPES, BOOKING_STATUS, PAYMENT_STATUS } from '../src/utils/constants.js';

process.env.NODE_ENV = 'test';

const futureDate = (daysAhead = 7) =>
  new Date(Date.now() + daysAhead * 86400000).toISOString().split('T')[0];

const signWebhook = (payload, secret) =>
  crypto.createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');

describe('Phase 2 Payment Security & Transaction Integrity (AUD-004)', () => {
  let mongod;
  let server;
  let baseUrl;
  let tokenA;
  let tokenB;
  let originStation;
  let destStation;
  let schedule;

  const createPendingBooking = async (token, dayOffset) => {
    const res = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        scheduleId: schedule._id,
        originStationId: originStation._id,
        destinationStationId: destStation._id,
        travelDate: futureDate(dayOffset),
        trainClass: TRAIN_CLASSES.SECOND,
        passengers: 1,
        passengerDetails: [{ name: 'Pay Test Passenger', email: 'paya@example.com' }],
      }),
    });
    const resText = await res.text();
    assert.equal(res.status, 201, `Pending booking creation failed: ${resText}`);
    return JSON.parse(resText).data;
  };

  before(async () => {
    mongod = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      instanceOpts: [{ launchTimeout: 30000 }],
    });
    await mongoose.connect(mongod.getUri());
    await Promise.all([
      TrainTrip.init(),
      Coach.init(),
      Seat.init(),
      SeatInventory.init(),
      Booking.init(),
      Payment.init(),
      Ticket.init(),
    ]);
    const { app } = await import('../src/server.js');
    server = app.listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;

    originStation = await Station.create({
      name: 'Pay Colombo',
      code: 'PCO',
      city: 'Colombo',
      province: 'Western',
      latitude: 6.9344,
      longitude: 79.8504,
    });
    destStation = await Station.create({
      name: 'Pay Galle',
      code: 'PGL',
      city: 'Galle',
      province: 'Southern',
      latitude: 6.0329,
      longitude: 80.2168,
    });
    const train = await Train.create({
      trainNumber: '8801',
      trainName: 'Payment Guard Express',
      trainType: 'Express',
    });
    const route = await Route.create({
      routeCode: 'PAY-RT-1',
      routeName: 'Pay Colombo - Galle',
      trainId: train._id,
      originStation: originStation._id,
      destinationStation: destStation._id,
      duration: '2h 15m',
      distance: 115,
      stops: [
        { station: originStation._id, stopOrder: 1, distanceFromOrigin: 0 },
        { station: destStation._id, stopOrder: 2, distanceFromOrigin: 115 },
      ],
    });
    schedule = await Schedule.create({
      scheduleCode: 'PAY-SCH-1',
      trainId: train._id,
      routeId: route._id,
      departureTime: '07:15',
      arrivalTime: '09:30',
      operatingDays: ['DAILY'],
    });
    await Fare.create({
      originStation: originStation._id,
      destinationStation: destStation._id,
      trainClass: TRAIN_CLASSES.SECOND,
      passengerType: PASSENGER_TYPES.ADULT,
      amount: 750,
    });

    const regA = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Pay User A',
        email: 'paya@example.com',
        password: 'PayPassword123',
      }),
    });
    tokenA = (await regA.json()).data.token;

    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Pay User B',
        email: 'payb@example.com',
        password: 'PayPassword123',
      }),
    });
    tokenB = (await regB.json()).data.token;
  });

  after(async () => {
    delete process.env.PAYMENT_MODE;
    delete process.env.PAYMENT_GATEWAY_PROVIDER;
    delete process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET;
    if (server) server.close();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('1. Demo mode: confirms demo payment with explicit demo markers, issues demo tickets, and blocks duplicate payment', async () => {
    process.env.PAYMENT_MODE = 'demo';

    const cfgRes = await fetch(`${baseUrl}/payments/config`);
    assert.equal(cfgRes.status, 200);
    const cfg = (await cfgRes.json()).data;
    assert.equal(cfg.mode, 'demo');
    assert.equal(cfg.demoEnabled, true);

    const booking = await createPendingBooking(tokenA, 7);

    const payRes = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ bookingId: booking._id, demoCardNumber: '4242 4242 4242 4242' }),
    });
    assert.equal(payRes.status, 201);
    const payData = (await payRes.json()).data;
    assert.equal(payData.isDemo, true);
    assert.equal(payData.payment.isDemo, true);
    assert.ok(payData.payment.paymentReference.startsWith('DEMO-PAY-'));
    assert.ok(payData.payment.transactionReference.startsWith('DEMO-TXN-'));
    assert.equal(payData.tickets.length, 1);
    assert.equal(payData.tickets[0].isDemo, true);
    assert.equal(verifyTicketQr(payData.tickets[0].qrPayload), true);

    // Duplicate payment request must be rejected with 400
    const dupRes = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ bookingId: booking._id, demoCardNumber: '4242 4242 4242 4242' }),
    });
    assert.equal(dupRes.status, 400);
  });

  it('2. Demo mode: failed payment (0002) returns 402, preserves PENDING_PAYMENT, and issues zero tickets', async () => {
    process.env.PAYMENT_MODE = 'demo';
    const booking = await createPendingBooking(tokenA, 8);

    const failRes = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ bookingId: booking._id, demoCardNumber: '4000 0000 0000 0002' }),
    });
    assert.equal(failRes.status, 402);

    const freshBooking = await Booking.findById(booking._id);
    assert.equal(freshBooking.bookingStatus, BOOKING_STATUS.PENDING_PAYMENT);
    assert.equal(freshBooking.paymentStatus, PAYMENT_STATUS.FAILED);

    const persistedPayment = await Payment.findOne({ booking: booking._id });
    assert.ok(persistedPayment, 'Failed demo payment record should be persisted');
    assert.equal(persistedPayment.status, PAYMENT_STATUS.FAILED);
    assert.equal(persistedPayment.isDemo, true);

    const tickets = await Ticket.find({ bookingId: booking._id });
    assert.equal(tickets.length, 0);
  });

  it('3. Production mode: rejects simulated payments (503 unconfigured / 400 direct card) and issues zero tickets', async () => {
    process.env.PAYMENT_MODE = 'production';
    delete process.env.PAYMENT_GATEWAY_PROVIDER;
    delete process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET;

    const cfgRes = await fetch(`${baseUrl}/payments/config`);
    const cfg = (await cfgRes.json()).data;
    assert.equal(cfg.mode, 'production');
    assert.equal(cfg.demoEnabled, false);
    assert.equal(cfg.gatewayConfigured, false);

    const booking = await createPendingBooking(tokenA, 9);

    // Unconfigured production gateway -> 503 Service Unavailable
    const unavailRes = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ bookingId: booking._id, demoCardNumber: '4242 4242 4242 4242' }),
    });
    assert.equal(unavailRes.status, 503);

    // Webhook without configured gateway -> 503
    const unavailHook = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventId: 'evt-0', bookingReference: booking.bookingReference }),
    });
    assert.equal(unavailHook.status, 503);

    // Booking remains PENDING_PAYMENT and zero tickets issued
    const fresh = await Booking.findById(booking._id);
    assert.equal(fresh.bookingStatus, BOOKING_STATUS.PENDING_PAYMENT);
    assert.equal((await Ticket.find({ bookingId: booking._id })).length, 0);

    // Even when gateway env vars are configured, direct simulated card approval is rejected (400)
    process.env.PAYMENT_GATEWAY_PROVIDER = 'TEST_GATEWAY';
    process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET = 'test-gateway-webhook-secret-32-bytes!!';

    const directCardRes = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenA}` },
      body: JSON.stringify({ bookingId: booking._id, demoCardNumber: '4242 4242 4242 4242' }),
    });
    assert.equal(directCardRes.status, 400);
  });

  it('4. Production webhook verification: enforces signature, amount, currency, bookingRef, and idempotency', async () => {
    process.env.PAYMENT_MODE = 'production';
    process.env.PAYMENT_GATEWAY_PROVIDER = 'TEST_GATEWAY';
    const webhookSecret = 'test-gateway-webhook-secret-32-bytes!!';
    process.env.PAYMENT_GATEWAY_WEBHOOK_SECRET = webhookSecret;

    const booking = await createPendingBooking(tokenA, 10);

    // Invalid signature -> 401
    const badSigPayload = {
      eventId: 'evt-bad-sig',
      bookingReference: booking.bookingReference,
      transactionReference: 'GW-TXN-1',
      amount: booking.totalAmount,
      currency: 'LKR',
      status: 'PAID',
    };
    const badSigRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-payment-signature': 'invalid-sig' },
      body: JSON.stringify(badSigPayload),
    });
    assert.equal(badSigRes.status, 401);

    // Wrong booking reference -> 404
    const badRefPayload = { ...badSigPayload, eventId: 'evt-bad-ref', bookingReference: 'TL-9999-000000' };
    const badRefRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-signature': signWebhook(badRefPayload, webhookSecret),
      },
      body: JSON.stringify(badRefPayload),
    });
    assert.equal(badRefRes.status, 404);

    // Incorrect transaction amount -> 400
    const badAmtPayload = { ...badSigPayload, eventId: 'evt-bad-amt', amount: 1 };
    const badAmtRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-signature': signWebhook(badAmtPayload, webhookSecret),
      },
      body: JSON.stringify(badAmtPayload),
    });
    assert.equal(badAmtRes.status, 400);

    // Valid signed webhook with PAID -> 200, confirms booking & issues non-demo ticket
    const validPayload = {
      eventId: 'evt-valid-001',
      bookingReference: booking.bookingReference,
      transactionReference: 'GW-TXN-VERIFIED-001',
      amount: booking.totalAmount,
      currency: 'LKR',
      status: 'PAID',
    };
    const validRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-signature': signWebhook(validPayload, webhookSecret),
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(validRes.status, 200);
    const validBody = (await validRes.json()).data;
    assert.equal(validBody.verified, true);
    assert.equal(validBody.payment.isDemo, false);
    assert.equal(validBody.tickets.length, 1);
    assert.equal(validBody.tickets[0].isDemo, false);

    // Duplicate webhook delivery -> idempotent 200, still only 1 ticket in DB
    const dupHookRes = await fetch(`${baseUrl}/payments/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-signature': signWebhook(validPayload, webhookSecret),
      },
      body: JSON.stringify(validPayload),
    });
    assert.equal(dupHookRes.status, 200);
    assert.equal((await dupHookRes.json()).data.duplicate, true);
    assert.equal((await Ticket.find({ bookingId: booking._id })).length, 1);

    // Unauthorized passenger B still cannot view Passenger A's payment (403)
    const crossRes = await fetch(`${baseUrl}/payments/booking/${booking._id}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    assert.equal(crossRes.status, 403);
  });
});
