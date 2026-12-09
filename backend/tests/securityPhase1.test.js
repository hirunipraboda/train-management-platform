import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { signAuthToken } from '../src/middleware/authMiddleware.js';
import { validateSecuritySecrets, getJwtSecret, getTicketQrSecret } from '../src/config/secrets.js';
import { verifyTicketQr } from '../src/services/paymentService.js';
import { Station } from '../src/models/Station.js';
import { Train } from '../src/models/Train.js';
import { Route } from '../src/models/Route.js';
import { Schedule } from '../src/models/Schedule.js';
import { Fare } from '../src/models/Fare.js';
import { TrainTrip } from '../src/models/TrainTrip.js';
import { Coach } from '../src/models/Coach.js';
import { Seat } from '../src/models/Seat.js';
import { SeatInventory } from '../src/models/SeatInventory.js';
import { Booking } from '../src/models/Booking.js';
import { Payment } from '../src/models/Payment.js';
import { Ticket } from '../src/models/Ticket.js';
import { TransportIssue } from '../src/models/TransportIssue.js';
import { ROLES, TRAIN_CLASSES, PASSENGER_TYPES } from '../src/utils/constants.js';

process.env.NODE_ENV = 'test';

const getFutureDateStr = (daysAhead = 5) => {
  const d = new Date(Date.now() + daysAhead * 86400000);
  return d.toISOString().split('T')[0];
};

describe('Phase 1 Critical Security Remediation (AUD-001, AUD-002, AUD-003)', () => {
  let mongod;
  let server;
  let baseUrl;

  let passengerAToken;
  let passengerAId;
  let passengerBToken;
  let passengerBId;
  let adminToken;
  let operatorToken;

  let originStation;
  let destStation;
  let schedule;
  let bookingA;
  let bookingB;
  let paymentB;
  let testIssue;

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

    // Seed railway fixtures
    originStation = await Station.create({
      name: 'Sec Colombo Fort',
      code: 'SCF',
      city: 'Colombo',
      province: 'Western',
      latitude: 6.9344,
      longitude: 79.8504,
    });
    destStation = await Station.create({
      name: 'Sec Kandy',
      code: 'SKD',
      city: 'Kandy',
      province: 'Central',
      latitude: 7.2906,
      longitude: 80.6337,
    });
    const train = await Train.create({
      trainNumber: '9001',
      trainName: 'Security Test Express',
      trainType: 'Express',
    });
    const route = await Route.create({
      routeCode: 'SEC-RT-1',
      routeName: 'Sec Colombo - Kandy',
      trainId: train._id,
      originStation: originStation._id,
      destinationStation: destStation._id,
      duration: '2h 30m',
      distance: 115,
      stops: [
        { station: originStation._id, stopOrder: 1, distanceFromOrigin: 0 },
        { station: destStation._id, stopOrder: 2, distanceFromOrigin: 115 },
      ],
    });
    schedule = await Schedule.create({
      scheduleCode: 'SEC-SCH-1',
      trainId: train._id,
      routeId: route._id,
      departureTime: '08:00',
      arrivalTime: '10:30',
      operatingDays: ['DAILY'],
    });
    await Fare.create({
      originStation: originStation._id,
      destinationStation: destStation._id,
      trainClass: TRAIN_CLASSES.SECOND,
      passengerType: PASSENGER_TYPES.ADULT,
      amount: 500,
    });

    // Register Passenger A & Passenger B
    const regA = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Passenger Alpha',
        email: 'alpha@example.com',
        password: 'AlphaPassword123',
      }),
    });
    const bodyA = await regA.json();
    passengerAToken = bodyA.data.token;
    passengerAId = bodyA.data.user.id;

    const regB = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Passenger Beta',
        email: 'beta@example.com',
        password: 'BetaPassword123',
      }),
    });
    const bodyB = await regB.json();
    passengerBToken = bodyB.data.token;
    passengerBId = bodyB.data.user.id;

    adminToken = signAuthToken({ id: 'sec-admin-1', role: ROLES.ADMIN });
    operatorToken = signAuthToken({ id: 'sec-op-1', role: ROLES.OPERATOR });

    // Create Booking A (attempting to spoof userId = passengerBId in payload must be ignored)
    const createA = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passengerAToken}`,
      },
      body: JSON.stringify({
        scheduleId: schedule._id,
        originStationId: originStation._id,
        destinationStationId: destStation._id,
        travelDate: getFutureDateStr(5),
        trainClass: TRAIN_CLASSES.SECOND,
        passengers: 1,
        passengerDetails: [{ name: 'Passenger Alpha', email: 'alpha@example.com' }],
        userId: passengerBId, // Spoof attempt
      }),
    });
    const createAText = await createA.text();
    assert.equal(createA.status, 201, `Booking A creation failed: ${createAText}`);
    bookingA = JSON.parse(createAText).data;
    assert.equal(String(bookingA.user), passengerAId);

    // Create Booking B & Pay for Booking B (generates payment + tickets)
    const createB = await fetch(`${baseUrl}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passengerBToken}`,
      },
      body: JSON.stringify({
        scheduleId: schedule._id,
        originStationId: originStation._id,
        destinationStationId: destStation._id,
        travelDate: getFutureDateStr(6),
        trainClass: TRAIN_CLASSES.SECOND,
        passengers: 1,
        passengerDetails: [{ name: 'Passenger Beta', email: 'beta@example.com' }],
      }),
    });
    const createBText = await createB.text();
    assert.equal(createB.status, 201, `Booking B creation failed: ${createBText}`);
    bookingB = JSON.parse(createBText).data;

    const payB = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passengerBToken}`,
      },
      body: JSON.stringify({ bookingId: bookingB._id }),
    });
    assert.equal(payB.status, 201);
    const payBBody = (await payB.json()).data;
    paymentB = payBBody.payment;
    assert.ok(payBBody.tickets.length === 1);
    assert.equal(verifyTicketQr(payBBody.tickets[0].qrPayload), true);

    testIssue = await TransportIssue.create({
      reportId: 'TT-SEC-101',
      issueType: 'TRAIN_DELAY',
      description: 'Signal failure outside Polgahawela junction',
      severity: 'HIGH',
      status: 'UNDER_REVIEW',
    });
  });

  after(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  // ==================== AUD-001: BOOKING AUTHORIZATION ====================

  it('AUD-001 (Bookings): Rejects unauthenticated booking list, details, tickets, and cancel with 401', async () => {
    assert.equal((await fetch(`${baseUrl}/bookings`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/bookings/${bookingB._id}`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/bookings/${bookingB._id}/tickets`)).status, 401);
    assert.equal(
      (await fetch(`${baseUrl}/bookings/${bookingB._id}/cancel`, { method: 'PUT' })).status,
      401
    );
  });

  it('AUD-001 (Bookings): Blocks Passenger A from accessing/cancelling Passenger B bookings & tickets (403)', async () => {
    const headersA = { Authorization: `Bearer ${passengerAToken}` };

    // GET /api/bookings only returns Passenger A's bookings
    const listA = await fetch(`${baseUrl}/bookings`, { headers: headersA });
    assert.equal(listA.status, 200);
    const listABody = (await listA.json()).data;
    assert.equal(listABody.length, 1);
    assert.equal(listABody[0]._id, bookingA._id);

    // Cross-user access must return 403
    assert.equal((await fetch(`${baseUrl}/bookings/${bookingB._id}`, { headers: headersA })).status, 403);
    assert.equal(
      (await fetch(`${baseUrl}/bookings/${bookingB._id}/tickets`, { headers: headersA })).status,
      403
    );
    assert.equal(
      (await fetch(`${baseUrl}/bookings/${bookingB._id}/cancel`, { method: 'PUT', headers: headersA }))
        .status,
      403
    );
  });

  it('AUD-001 (Bookings): Allows Passenger A to access own booking/tickets and ADMIN to access bookings', async () => {
    const headersA = { Authorization: `Bearer ${passengerAToken}` };
    const headersB = { Authorization: `Bearer ${passengerBToken}` };
    const headersAdmin = { Authorization: `Bearer ${adminToken}` };

    assert.equal((await fetch(`${baseUrl}/bookings/${bookingA._id}`, { headers: headersA })).status, 200);
    assert.equal(
      (await fetch(`${baseUrl}/bookings/${bookingB._id}/tickets`, { headers: headersB })).status,
      200
    );
    assert.equal((await fetch(`${baseUrl}/bookings/${bookingB._id}`, { headers: headersAdmin })).status, 200);
  });

  // ==================== AUD-001: PAYMENT AUTHORIZATION ====================

  it('AUD-001 (Payments): Rejects unauthenticated payment creation and retrieval with 401', async () => {
    const unauthCreate = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId: bookingA._id }),
    });
    assert.equal(unauthCreate.status, 401);
    assert.equal((await fetch(`${baseUrl}/payments/${paymentB._id}`)).status, 401);
    assert.equal((await fetch(`${baseUrl}/payments/booking/${bookingB._id}`)).status, 401);
  });

  it('AUD-001 (Payments): Blocks Passenger A from paying for or viewing Passenger B payments (403)', async () => {
    const headersA = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${passengerAToken}`,
    };

    const crossPay = await fetch(`${baseUrl}/payments/create`, {
      method: 'POST',
      headers: headersA,
      body: JSON.stringify({ bookingId: bookingB._id, userId: passengerBId }),
    });
    assert.equal(crossPay.status, 403);

    const crossGetById = await fetch(`${baseUrl}/payments/${paymentB._id}`, { headers: headersA });
    assert.equal(crossGetById.status, 403);

    const crossGetByBooking = await fetch(`${baseUrl}/payments/booking/${bookingB._id}`, {
      headers: headersA,
    });
    assert.equal(crossGetByBooking.status, 403);

    // Passenger B CAN view their own payment
    const ownPayment = await fetch(`${baseUrl}/payments/booking/${bookingB._id}`, {
      headers: { Authorization: `Bearer ${passengerBToken}` },
    });
    assert.equal(ownPayment.status, 200);
  });

  // ==================== AUD-002: ISSUE AUTHORIZATION ====================

  it('AUD-002 (Issues): Blocks unauthenticated (401) and passenger (403) status updates & deletions', async () => {
    const unauthStatus = await fetch(`${baseUrl}/issues/${testIssue._id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    assert.equal(unauthStatus.status, 401);

    const unauthDel = await fetch(`${baseUrl}/issues/${testIssue._id}`, { method: 'DELETE' });
    assert.equal(unauthDel.status, 401);

    const passStatus = await fetch(`${baseUrl}/issues/${testIssue._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passengerAToken}`,
      },
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    assert.equal(passStatus.status, 403);

    const passDel = await fetch(`${baseUrl}/issues/${testIssue._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${passengerAToken}` },
    });
    assert.equal(passDel.status, 403);
  });

  it('AUD-002 (Issues): Allows OPERATOR status update (no delete) and ADMIN status update + delete', async () => {
    const opStatus = await fetch(`${baseUrl}/issues/${testIssue._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${operatorToken}`,
      },
      body: JSON.stringify({ status: 'IN_PROGRESS' }),
    });
    assert.equal(opStatus.status, 200);

    // Operator cannot delete issues (ADMIN only)
    const opDel = await fetch(`${baseUrl}/issues/${testIssue._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${operatorToken}` },
    });
    assert.equal(opDel.status, 403);

    // Admin can resolve & delete
    const adminStatus = await fetch(`${baseUrl}/issues/${testIssue._id}/status`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status: 'RESOLVED' }),
    });
    assert.equal(adminStatus.status, 200);

    const adminDel = await fetch(`${baseUrl}/issues/${testIssue._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminDel.status, 200);
  });

  // ==================== AUD-003: SECRET VALIDATION ====================

  it('AUD-003 (Secrets): Production startup fails when JWT_SECRET or TICKET_QR_SECRET is missing or < 32 bytes', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;
    const prevQr = process.env.TICKET_QR_SECRET;

    try {
      process.env.NODE_ENV = 'production';

      // Missing JWT_SECRET
      delete process.env.JWT_SECRET;
      process.env.TICKET_QR_SECRET = 'a'.repeat(32);
      assert.throws(() => validateSecuritySecrets(), /JWT_SECRET/);

      // Short JWT_SECRET (< 32 bytes)
      process.env.JWT_SECRET = 'too-short-secret';
      assert.throws(() => validateSecuritySecrets(), /at least 32 bytes/);

      // Missing TICKET_QR_SECRET
      process.env.JWT_SECRET = 'b'.repeat(32);
      delete process.env.TICKET_QR_SECRET;
      assert.throws(() => validateSecuritySecrets(), /TICKET_QR_SECRET/);

      // Short TICKET_QR_SECRET (< 32 bytes)
      process.env.TICKET_QR_SECRET = 'short-qr-secret';
      assert.throws(() => validateSecuritySecrets(), /at least 32 bytes/);

      // Valid 32+ byte secrets pass
      process.env.TICKET_QR_SECRET = 'c'.repeat(32);
      assert.equal(validateSecuritySecrets(), true);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
      if (prevQr === undefined) delete process.env.TICKET_QR_SECRET;
      else process.env.TICKET_QR_SECRET = prevQr;
    }
  });

  it('AUD-003 (Secrets): Development mode works without hardcoded fallback literals in source', () => {
    assert.ok(getJwtSecret().length >= 16);
    assert.ok(getTicketQrSecret().length >= 16);

    const jwtSrc = fs.readFileSync(path.resolve('src/utils/jwt.js'), 'utf8');
    const paySrc = fs.readFileSync(path.resolve('src/services/paymentService.js'), 'utf8');
    const secSrc = fs.readFileSync(path.resolve('src/config/secrets.js'), 'utf8');

    assert.equal(jwtSrc.includes('traintrack-sri-lanka-dev-jwt-secret'), false);
    assert.equal(paySrc.includes('traintrack-dev-jwt-secret'), false);
    assert.equal(secSrc.includes('traintrack-dev'), false);
  });
});
