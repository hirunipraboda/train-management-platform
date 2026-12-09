import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';

import { Station } from '../src/models/Station.js';
import { Train } from '../src/models/Train.js';
import { Route } from '../src/models/Route.js';
import { Schedule } from '../src/models/Schedule.js';
import { TrainTrip } from '../src/models/TrainTrip.js';
import { SeatInventory } from '../src/models/SeatInventory.js';
import { Ticket } from '../src/models/Ticket.js';
import { Booking } from '../src/models/Booking.js';
import { Fare } from '../src/models/Fare.js';

import { stationService } from '../src/services/stationService.js';
import { trainService } from '../src/services/trainService.js';
import { routeService } from '../src/services/routeService.js';
import { scheduleService } from '../src/services/scheduleService.js';
import { tripService, doesScheduleOperateOnDate } from '../src/services/tripService.js';
import { seatInventoryService } from '../src/services/seatInventoryService.js';
import { bookingService } from '../src/services/bookingService.js';
import { paymentService } from '../src/services/paymentService.js';
import { signAuthToken } from '../src/middleware/authMiddleware.js';
import { ROLES, TRAIN_CLASSES, BOOKING_STATUS, PAYMENT_STATUS, TRIP_STATUS } from '../src/utils/constants.js';

let replset;
let server;
let baseUrl;
let adminToken;

let fort, polgahawela, peradeniya, kandy, jaffna;
let expressTrain, nightMailTrain;
let mainRoute, overnightRoute;
let mainSchedule, overnightSchedule;

// Pick a guaranteed future Monday date in YYYY-MM-DD
const getNextMondayStr = () => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 14);
  while (d.getUTCDay() !== 1) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d.toISOString().split('T')[0];
};

const addDaysStr = (dateStr, days) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().split('T')[0];
};

describe('TrainTrack Railway Booking & Timetable System', () => {
  before(async () => {
    replset = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      instanceOpts: [{ launchTimeout: 30000 }],
    });
    const uri = replset.getUri();
    await mongoose.connect(uri);

    const { app } = await import('../src/server.js');
    adminToken = signAuthToken({ id: 'admin-1', role: ROLES.ADMIN });
    server = app.listen(0);
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}/api`;
  });

  after(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (replset) await replset.stop();
  });

  it('1. Station & Train Management: creates, searches, prevents duplicate codes, and deactivates', async () => {
    fort = await stationService.createStation({
      name: 'Colombo Fort',
      code: 'FOT',
      city: 'Colombo',
      province: 'Western',
      latitude: 6.934,
      longitude: 79.85,
      isMajorHub: true,
    });
    polgahawela = await stationService.createStation({
      name: 'Polgahawela',
      code: 'PLG',
      city: 'Polgahawela',
      province: 'North Western',
      latitude: 7.334,
      longitude: 80.299,
    });
    peradeniya = await stationService.createStation({
      name: 'Peradeniya',
      code: 'PDA',
      city: 'Peradeniya',
      province: 'Central',
      latitude: 7.263,
      longitude: 80.597,
    });
    kandy = await stationService.createStation({
      name: 'Kandy',
      code: 'KDT',
      city: 'Kandy',
      province: 'Central',
      latitude: 7.291,
      longitude: 80.632,
    });
    jaffna = await stationService.createStation({
      name: 'Jaffna',
      code: 'JFN',
      city: 'Jaffna',
      province: 'Northern',
      latitude: 9.661,
      longitude: 80.025,
    });

    await assert.rejects(
      () =>
        stationService.createStation({
          name: 'Duplicate Fort',
          code: 'FOT',
          city: 'Colombo',
          province: 'Western',
          latitude: 6.9,
          longitude: 79.8,
        }),
      (err) => err.statusCode === 409
    );

    const searchRes = await stationService.getAllStations({ search: 'KDT' });
    assert.equal(searchRes.length, 1);
    assert.equal(searchRes[0].name, 'Kandy');

    const tempStation = await stationService.createStation({
      name: 'Temp Halt',
      code: 'TMP',
      city: 'Test',
      province: 'Western',
      latitude: 6.9,
      longitude: 79.9,
    });
    const deactivated = await stationService.deactivateStation(tempStation._id);
    assert.equal(deactivated.active, false);

    expressTrain = await trainService.createTrain({
      trainNumber: '1005',
      trainName: 'Podi Menike',
      trainType: 'Express',
      coachConfigurations: [
        { coachCode: 'FC-1', trainClass: TRAIN_CLASSES.FIRST, seatCount: 2, seatsPerRow: 2 },
        { coachCode: 'SC-1', trainClass: TRAIN_CLASSES.SECOND, seatCount: 4, seatsPerRow: 2 },
      ],
    });

    nightMailTrain = await trainService.createTrain({
      trainNumber: '4089',
      trainName: 'Jaffna Night Mail',
      trainType: 'Express',
      coachConfigurations: [
        { coachCode: 'FC-1', trainClass: TRAIN_CLASSES.FIRST, seatCount: 4, seatsPerRow: 2 },
        { coachCode: 'SC-1', trainClass: TRAIN_CLASSES.SECOND, seatCount: 6, seatsPerRow: 2 },
      ],
    });

    assert.equal(expressTrain.coachConfigurations.length, 2);
  });

  it('2. Route Management: validates stop sequences and computes distance/duration', async () => {
    // Reject non-increasing stopOrder
    await assert.rejects(
      () =>
        routeService.createRoute({
          trainId: expressTrain._id,
          originStation: fort._id,
          destinationStation: kandy._id,
          stops: [
            { station: fort._id, stopOrder: 1, departureTime: '05:55', distanceFromOrigin: 0 },
            { station: kandy._id, stopOrder: 1, arrivalTime: '08:50', distanceFromOrigin: 120 },
          ],
        }),
      (err) => err.statusCode === 400
    );

    mainRoute = await routeService.createRoute({
      routeCode: 'MAIN-1005',
      routeName: 'Colombo Fort - Kandy Main Line',
      trainId: expressTrain._id,
      originStation: fort._id,
      destinationStation: kandy._id,
      stops: [
        { station: fort._id, stopOrder: 1, departureTime: '05:55', distanceFromOrigin: 0 },
        { station: polgahawela._id, stopOrder: 2, arrivalTime: '07:10', departureTime: '07:12', distanceFromOrigin: 73 },
        { station: peradeniya._id, stopOrder: 3, arrivalTime: '08:35', departureTime: '08:37', distanceFromOrigin: 114 },
        { station: kandy._id, stopOrder: 4, arrivalTime: '08:50', distanceFromOrigin: 120 },
      ],
    });

    assert.equal(mainRoute.distance, 120);
    assert.equal(mainRoute.duration, '2h 55m');
    assert.equal(mainRoute.durationMinutes, 175);

    overnightRoute = await routeService.createRoute({
      routeCode: 'NIGHT-4089',
      routeName: 'Colombo Fort - Jaffna Night Mail',
      trainId: nightMailTrain._id,
      originStation: fort._id,
      destinationStation: jaffna._id,
      stops: [
        { station: fort._id, stopOrder: 1, departureTime: '20:30', dayOffset: 0, distanceFromOrigin: 0 },
        { station: polgahawela._id, stopOrder: 2, arrivalTime: '21:45', departureTime: '21:50', dayOffset: 0, distanceFromOrigin: 73 },
        { station: jaffna._id, stopOrder: 3, arrivalTime: '05:15', dayOffset: 1, distanceFromOrigin: 398 },
      ],
    });

    assert.equal(overnightRoute.duration, '8h 45m');
    assert.equal(overnightRoute.durationMinutes, 525);
  });

  it('3. Schedule Creation, Validation & Operating-Day Calculations', async () => {
    const mondayStr = getNextMondayStr();
    const tuesdayStr = addDaysStr(mondayStr, 1);
    const wednesdayStr = addDaysStr(mondayStr, 2);

    mainSchedule = await scheduleService.createSchedule({
      scheduleCode: 'SCH-1005',
      trainId: expressTrain._id,
      routeId: mainRoute._id,
      departureTime: '05:55',
      arrivalTime: '08:50',
      operatingDays: ['MON', 'WED', 'FRI'],
      effectiveFrom: new Date(`${mondayStr}T00:00:00Z`),
      effectiveTo: new Date(`${addDaysStr(mondayStr, 30)}T23:59:59Z`),
      cancelledDates: [wednesdayStr],
    });

    overnightSchedule = await scheduleService.createSchedule({
      scheduleCode: 'SCH-4089',
      trainId: nightMailTrain._id,
      routeId: overnightRoute._id,
      departureTime: '20:30',
      arrivalTime: '05:15',
      arrivalDayOffset: 1,
      operatingDays: ['DAILY'],
    });

    assert.equal(doesScheduleOperateOnDate(mainSchedule, mondayStr).operates, true);
    assert.equal(doesScheduleOperateOnDate(mainSchedule, tuesdayStr).operates, false);
    assert.equal(doesScheduleOperateOnDate(mainSchedule, wednesdayStr).operates, false);
  });

  it('4. Date-Based Trip Generation & Duplicate Trip Prevention', async () => {
    const mondayStr = getNextMondayStr();

    const trip1 = await tripService.ensureTripForScheduleAndDate(mainSchedule, mondayStr);
    const trip2 = await tripService.ensureTripForScheduleAndDate(mainSchedule, mondayStr);
    assert.equal(String(trip1._id), String(trip2._id));

    const generated = await tripService.generateTripsForDate(mondayStr);
    assert.ok(generated.length >= 2);

    const count = await TrainTrip.countDocuments({ scheduleId: mainSchedule._id, journeyDate: mondayStr });
    assert.equal(count, 1);
  });

  it('5, 6 & 7. Date-Based Journey Search: Direct, Intermediate, Reverse Rejection & Overnight', async () => {
    const mondayStr = getNextMondayStr();
    const tuesdayStr = addDaysStr(mondayStr, 1);

    // Seed fare for Fort -> Kandy
    await Fare.create({
      originStation: fort._id,
      destinationStation: kandy._id,
      trainClass: TRAIN_CLASSES.FIRST,
      passengerType: 'ADULT',
      amount: 3000,
    });

    // Direct match on Monday
    const directRes = await scheduleService.searchSchedules({
      from: 'Colombo Fort',
      to: 'Kandy',
      date: mondayStr,
    });
    assert.equal(directRes.length, 1);
    assert.equal(directRes[0].trainNumber, '1005');
    assert.equal(directRes[0].fares.FIRST.perPassenger, 3000);
    assert.equal(directRes[0].seatAvailability.FIRST.availableSeats, 2);

    // Not operating on Tuesday
    const tuesdayRes = await scheduleService.searchSchedules({
      from: 'Colombo Fort',
      to: 'Kandy',
      date: tuesdayStr,
    });
    assert.equal(tuesdayRes.length, 0);

    // Intermediate station matching: Polgahawela -> Peradeniya
    const interRes = await scheduleService.searchSchedules({
      from: 'PLG',
      to: 'Peradeniya',
      date: mondayStr,
    });
    assert.equal(interRes.length, 1);
    assert.equal(interRes[0].departureTime, '07:12');
    assert.equal(interRes[0].arrivalTime, '08:35');
    assert.equal(interRes[0].intermediateStations.length, 2);

    // Reverse direction must NOT match
    const reverseRes = await scheduleService.searchSchedules({
      from: 'Peradeniya',
      to: 'Polgahawela',
      date: mondayStr,
    });
    assert.equal(reverseRes.length, 0);

    // Overnight journey
    const nightRes = await scheduleService.searchSchedules({
      from: 'Colombo Fort',
      to: 'Jaffna',
      date: mondayStr,
    });
    assert.equal(nightRes.length, 1);
    assert.equal(nightRes[0].isOvernight, true);
    assert.equal(nightRes[0].duration, '8h 45m');
    assert.equal(nightRes[0].durationMinutes, 525);
    assert.equal(nightRes[0].departureDateTime.date, mondayStr);
    assert.equal(nightRes[0].arrivalDateTime.date, tuesdayStr);
  });

  it('8. Segment-Based Seat Availability: non-overlapping segments share the same seat', async () => {
    const mondayStr = getNextMondayStr();

    await Fare.create({
      originStation: fort._id,
      destinationStation: polgahawela._id,
      trainClass: TRAIN_CLASSES.FIRST,
      passengerType: 'ADULT',
      amount: 1800,
    });

    // Book both FIRST class seats (total = 2) from Fort (1) -> Polgahawela (2)
    const b1 = await bookingService.createBooking({
      scheduleId: mainSchedule._id,
      originStationId: fort._id,
      destinationStationId: polgahawela._id,
      travelDate: mondayStr,
      trainClass: TRAIN_CLASSES.FIRST,
      passengers: 2,
      passengerDetails: [{ name: 'Alice' }, { name: 'Bob' }],
    });
    assert.equal(b1.bookingStatus, BOOKING_STATUS.PENDING_PAYMENT);

    const trip = await TrainTrip.findOne({ scheduleId: mainSchedule._id, journeyDate: mondayStr });

    // Segment 1 -> 2 should now have 0 FIRST seats available
    const avail12 = await seatInventoryService.getTripAvailability({
      trip,
      route: mainRoute,
      fromStopOrder: 1,
      toStopOrder: 2,
      trainClass: TRAIN_CLASSES.FIRST,
    });
    assert.equal(avail12.FIRST.availableSeats, 0);

    // Segment 1 -> 4 overlaps [1,2), so 0 FIRST seats available
    const avail14 = await seatInventoryService.getTripAvailability({
      trip,
      route: mainRoute,
      fromStopOrder: 1,
      toStopOrder: 4,
      trainClass: TRAIN_CLASSES.FIRST,
    });
    assert.equal(avail14.FIRST.availableSeats, 0);

    // Non-overlapping segment 2 -> 4 (Polgahawela -> Kandy) still has 2 FIRST seats available!
    const avail24 = await seatInventoryService.getTripAvailability({
      trip,
      route: mainRoute,
      fromStopOrder: 2,
      toStopOrder: 4,
      trainClass: TRAIN_CLASSES.FIRST,
    });
    assert.equal(avail24.FIRST.availableSeats, 2);

    // Clean up b1 so later tests start fresh
    await bookingService.cancelBooking(b1._id);
  });

  it('9 & 10. Concurrent Seat Reservations & Duplicate Booking Prevention', async () => {
    const mondayStr = getNextMondayStr();

    // Duplicate idempotencyKey test
    const first = await bookingService.createBooking({
      scheduleId: mainSchedule._id,
      originStationId: fort._id,
      destinationStationId: kandy._id,
      travelDate: mondayStr,
      trainClass: TRAIN_CLASSES.FIRST,
      passengers: 1,
      passengerDetails: [{ name: 'Nimal' }],
      idempotencyKey: 'idem-key-123',
    });

    await assert.rejects(
      () =>
        bookingService.createBooking({
          scheduleId: mainSchedule._id,
          originStationId: fort._id,
          destinationStationId: kandy._id,
          travelDate: mondayStr,
          trainClass: TRAIN_CLASSES.FIRST,
          passengers: 1,
          passengerDetails: [{ name: 'Nimal' }],
          idempotencyKey: 'idem-key-123',
        }),
      (err) => err.statusCode === 409
    );

    // Only 1 FIRST seat remains! Fire two concurrent booking requests for that last seat
    const results = await Promise.allSettled([
      bookingService.createBooking({
        scheduleId: mainSchedule._id,
        originStationId: fort._id,
        destinationStationId: kandy._id,
        travelDate: mondayStr,
        trainClass: TRAIN_CLASSES.FIRST,
        passengers: 1,
        passengerDetails: [{ name: 'Concurrent User A' }],
      }),
      bookingService.createBooking({
        scheduleId: mainSchedule._id,
        originStationId: fort._id,
        destinationStationId: kandy._id,
        travelDate: mondayStr,
        trainClass: TRAIN_CLASSES.FIRST,
        passengers: 1,
        passengerDetails: [{ name: 'Concurrent User B' }],
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    assert.equal(rejected[0].reason.statusCode, 409);

    await bookingService.cancelBooking(first._id);
    await bookingService.cancelBooking(fulfilled[0].value._id);
  });

  it('11 & 12. Payment Verification, Ticket Generation & Cancellation/Refund', async () => {
    const mondayStr = getNextMondayStr();

    const booking = await bookingService.createBooking({
      scheduleId: mainSchedule._id,
      originStationId: fort._id,
      destinationStationId: kandy._id,
      travelDate: mondayStr,
      trainClass: TRAIN_CLASSES.FIRST,
      passengers: 1,
      passengerDetails: [{ name: 'Kamal Perera', email: 'kamal@example.com' }],
    });

    // Declined card (0002) must NOT confirm booking or issue tickets
    await assert.rejects(
      () =>
        paymentService.processPayment({
          bookingId: booking._id,
          demoCardNumber: '4242 4242 4242 0002',
          cardholderName: 'Kamal Perera',
        }),
      (err) => err.statusCode === 402
    );

    const afterFail = await Booking.findById(booking._id);
    assert.equal(afterFail.bookingStatus, BOOKING_STATUS.PENDING_PAYMENT);
    assert.equal(await Ticket.countDocuments({ bookingId: booking._id }), 0);

    // Valid card confirms booking, converts seat lock to BOOKED, and generates Ticket
    const payRes = await paymentService.processPayment({
      bookingId: booking._id,
      demoCardNumber: '4242 4242 4242 4242',
      cardholderName: 'Kamal Perera',
    });

    assert.equal(payRes.booking.bookingStatus, BOOKING_STATUS.CONFIRMED);
    assert.equal(payRes.booking.paymentStatus, PAYMENT_STATUS.PAID);
    assert.equal(payRes.tickets.length, 1);
    assert.equal(payRes.tickets[0].status, 'ACTIVE');

    // Cancel booking -> releases seat, cancels ticket, processes refund
    const cancelRes = await bookingService.cancelBooking(booking._id);
    assert.equal(cancelRes.booking.bookingStatus, BOOKING_STATUS.CANCELLED);
    assert.equal(cancelRes.booking.paymentStatus, PAYMENT_STATUS.REFUNDED);
    assert.ok(cancelRes.refundAmount > 0);
    assert.equal(await SeatInventory.countDocuments({ bookingId: booking._id }), 0);

    const cancelledTicket = await Ticket.findById(payRes.tickets[0]._id);
    assert.equal(cancelledTicket.status, 'CANCELLED');
  });

  it('13. Authorization & HTTP API integration checks', async () => {
    // Unauthenticated POST /api/stations must return 401
    const unauthRes = await fetch(`${baseUrl}/stations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Unauthorized', code: 'UNA', city: 'X', province: 'Y', latitude: 7, longitude: 80 }),
    });
    assert.equal(unauthRes.status, 401);

    // Passenger role POST /api/stations must return 403
    const passengerToken = signAuthToken({ id: 'p-1', role: ROLES.PASSENGER });
    const forbiddenRes = await fetch(`${baseUrl}/stations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passengerToken}`,
      },
      body: JSON.stringify({ name: 'Forbidden', code: 'FRB', city: 'X', province: 'Y', latitude: 7, longitude: 80 }),
    });
    assert.equal(forbiddenRes.status, 403);

    // Admin role POST /api/stations succeeds (201)
    const okRes = await fetch(`${baseUrl}/stations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ name: 'Galle', code: 'GLE', city: 'Galle', province: 'Southern', latitude: 6.03, longitude: 80.21 }),
    });
    assert.equal(okRes.status, 201);
    const okBody = await okRes.json();
    assert.equal(okBody.success, true);
    assert.equal(okBody.data.code, 'GLE');
  });
});
