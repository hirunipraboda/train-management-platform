import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';

import { stationService } from '../src/services/stationService.js';
import { trainService } from '../src/services/trainService.js';
import { routeService } from '../src/services/routeService.js';
import { scheduleService } from '../src/services/scheduleService.js';
import { tripService } from '../src/services/tripService.js';
import { tripSearchService } from '../src/services/tripSearchService.js';
import { TrainTrip } from '../src/models/TrainTrip.js';

let replset;
let server;
let baseUrl;

let fort, peradeniya, kandy, galle;
let expTrain, icTrain, slowTrain;
let expRoute, icRoute, slowRoute;
let expSchedule, icSchedule, slowSchedule;

const getNextMondayStr = () => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 21);
  while (d.getUTCDay() !== 1) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().split('T')[0];
};

const addDaysStr = (dateStr, days) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().split('T')[0];
};

describe('Phase 6: GET /api/trips/search & External Provider Resilience', () => {
  before(async () => {
    replset = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      instanceOpts: [{ launchTimeout: 30000 }],
    });
    await mongoose.connect(replset.getUri());

    const { app } = await import('../src/server.js');
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    fort = await stationService.createStation({
      name: 'Colombo Fort',
      code: 'FOT',
      city: 'Colombo',
      province: 'Western',
      latitude: 6.934,
      longitude: 79.85,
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
    galle = await stationService.createStation({
      name: 'Galle',
      code: 'GLE',
      city: 'Galle',
      province: 'Southern',
      latitude: 6.03,
      longitude: 80.21,
    });

    expTrain = await trainService.createTrain({ trainNumber: '1005', trainName: 'Podi Menike', trainType: 'Express' });
    icTrain = await trainService.createTrain({ trainNumber: '1041', trainName: 'Senkadagala', trainType: 'Intercity' });
    slowTrain = await trainService.createTrain({ trainNumber: '1055', trainName: 'Kandy Slow', trainType: 'Normal' });

    expRoute = await routeService.createRoute({
      trainId: expTrain._id,
      originStation: fort._id,
      destinationStation: kandy._id,
      stops: [
        { station: fort._id, stopOrder: 1, departureTime: '05:55', distanceFromOrigin: 0 },
        { station: peradeniya._id, stopOrder: 2, arrivalTime: '08:30', departureTime: '08:32', distanceFromOrigin: 114 },
        { station: kandy._id, stopOrder: 3, arrivalTime: '08:50', distanceFromOrigin: 120 },
      ],
    });
    icRoute = await routeService.createRoute({
      trainId: icTrain._id,
      originStation: fort._id,
      destinationStation: kandy._id,
      stops: [
        { station: fort._id, stopOrder: 1, departureTime: '10:35', distanceFromOrigin: 0 },
        { station: kandy._id, stopOrder: 2, arrivalTime: '13:30', distanceFromOrigin: 120 },
      ],
    });
    slowRoute = await routeService.createRoute({
      trainId: slowTrain._id,
      originStation: fort._id,
      destinationStation: kandy._id,
      stops: [
        { station: fort._id, stopOrder: 1, departureTime: '14:00', distanceFromOrigin: 0 },
        { station: peradeniya._id, stopOrder: 2, arrivalTime: '17:20', departureTime: '17:25', distanceFromOrigin: 114 },
        { station: kandy._id, stopOrder: 3, arrivalTime: '17:45', distanceFromOrigin: 120 },
      ],
    });

    expSchedule = await scheduleService.createSchedule({
      trainId: expTrain._id,
      routeId: expRoute._id,
      departureTime: '05:55',
      arrivalTime: '08:50',
      operatingDays: ['MON', 'WED', 'FRI'],
    });
    icSchedule = await scheduleService.createSchedule({
      trainId: icTrain._id,
      routeId: icRoute._id,
      departureTime: '10:35',
      arrivalTime: '13:30',
      operatingDays: ['DAILY'],
    });
    slowSchedule = await scheduleService.createSchedule({
      trainId: slowTrain._id,
      routeId: slowRoute._id,
      departureTime: '14:00',
      arrivalTime: '17:45',
      operatingDays: ['WEEKDAYS'],
    });
  });

  afterEach(() => {
    delete process.env.RAILWAY_API_BASE_URL;
    delete process.env.RAILWAY_API_KEY;
  });

  after(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (replset) await replset.stop();
  });

  it('1 & 2. Different origin/destination stations and travel dates via HTTP GET /api/trips/search', async () => {
    const monday = getNextMondayStr();
    const tuesday = addDaysStr(monday, 1);

    // Monday: Express + Intercity + Slow = 3 trains
    const monRes = await fetch(`${baseUrl}/trips/search?from=Colombo%20Fort&to=Kandy&date=${monday}`);
    assert.equal(monRes.status, 200);
    const monBody = await monRes.json();
    assert.equal(monBody.data.length, 3);
    assert.equal(monBody.data[0].operationalStatus.state, 'Scheduled');
    assert.equal(monBody.data[0].operationalStatus.verified, false);

    // Tuesday: Express (MON/WED/FRI) does not run -> 2 trains
    const tueRes = await fetch(`${baseUrl}/trips/search?from=Colombo%20Fort&to=Kandy&date=${tuesday}`);
    assert.equal(tueRes.status, 200);
    const tueBody = await tueRes.json();
    assert.equal(tueBody.data.length, 2);

    // Intermediate station origin: Peradeniya -> Kandy
    const interRes = await fetch(`${baseUrl}/trips/search?from=Peradeniya&to=Kandy&date=${monday}`);
    assert.equal(interRes.status, 200);
    const interBody = await interRes.json();
    assert.equal(interBody.data.length, 2); // Express & Slow stop at Peradeniya
    assert.equal(interBody.data[0].intermediateStops.length, 2);
  });

  it('3. Filters by Express, Intercity, and Slow (Normal) service types', async () => {
    const monday = getNextMondayStr();

    const expRes = await fetch(`${baseUrl}/trips/search?from=FOT&to=KDT&date=${monday}&type=Express`);
    const expBody = await expRes.json();
    assert.equal(expBody.data.length, 1);
    assert.equal(expBody.data[0].trainType, 'Express');

    const icRes = await fetch(`${baseUrl}/trips/search?from=FOT&to=KDT&date=${monday}&type=Intercity`);
    const icBody = await icRes.json();
    assert.equal(icBody.data.length, 1);
    assert.equal(icBody.data[0].trainType, 'Intercity');

    const slowRes = await fetch(`${baseUrl}/trips/search?from=FOT&to=KDT&date=${monday}&type=Slow`);
    const slowBody = await slowRes.json();
    assert.equal(slowBody.data.length, 1);
    assert.equal(slowBody.data[0].trainType, 'Normal');
  });

  it('4 & 5. Handles no matching trains and invalid stations cleanly', async () => {
    const monday = getNextMondayStr();

    // No matching trains for Galle -> Kandy
    const emptyRes = await fetch(`${baseUrl}/trips/search?from=Galle&to=Kandy&date=${monday}`);
    assert.equal(emptyRes.status, 200);
    const emptyBody = await emptyRes.json();
    assert.equal(emptyBody.data.length, 0);

    // Invalid station returns 404
    const invalidRes = await fetch(`${baseUrl}/trips/search?from=Atlantis&to=Kandy&date=${monday}`);
    assert.equal(invalidRes.status, 404);
    const invalidBody = await invalidRes.json();
    assert.equal(invalidBody.success, false);
  });

  it('6 & 7. Handles external API failure and falls back to stale cached data when available', async () => {
    const monday = getNextMondayStr();
    const sunday = addDaysStr(monday, 6); // No cached trips for Galle->Kandy or sunday yet

    process.env.RAILWAY_API_BASE_URL = 'https://authorized-partner.example.com';
    process.env.RAILWAY_API_KEY = 'secret-test-key';

    const failingFetch = async () => {
      throw new Error('ECONNREFUSED');
    };

    // No cached trips for Sunday on Galle -> Kandy -> throws 503
    await assert.rejects(
      () => tripSearchService.searchTrips({ from: 'Galle', to: 'Kandy', date: sunday }, { fetchImpl: failingFetch }),
      (err) => err.statusCode === 503
    );

    // Ensure cached TrainTrip exists for monday with expired cache
    const trip = await tripService.ensureTripForScheduleAndDate(expSchedule, monday);
    await TrainTrip.findByIdAndUpdate(trip._id, {
      'syncMetadata.provider': 'Authorized Partner',
      'syncMetadata.syncedAt': new Date(Date.now() - 3600 * 1000),
      'syncMetadata.cacheExpiresAt': new Date(Date.now() - 1800 * 1000),
    });

    // External API fails -> returns stale cached data with Unknown status
    const staleRes = await tripSearchService.searchTrips(
      { from: 'Colombo Fort', to: 'Kandy', date: monday, type: 'Express' },
      { fetchImpl: failingFetch }
    );
    assert.equal(staleRes.meta.cache.isStale, true);
    assert.equal(staleRes.journeys.length, 1);
    assert.equal(staleRes.journeys[0].operationalStatus.state, 'Unknown');
    assert.equal(staleRes.journeys[0].operationalStatus.stale, true);
  });

  it('8. Deduplicates duplicate train records from external provider', async () => {
    const monday = getNextMondayStr();
    process.env.RAILWAY_API_BASE_URL = 'https://authorized-partner.example.com';

    const mockFetchWithDuplicates = async () => ({
      ok: true,
      json: async () => ({
        data: [
          {
            trainNumber: '1005',
            trainName: 'Podi Menike',
            trainType: 'Express',
            journeyDate: monday,
            originStation: 'Colombo Fort',
            destinationStation: 'Kandy',
            departureTime: '05:55',
            arrivalTime: '08:50',
            operationalStatus: { state: 'Running', verified: true, source: 'Partner Feed', lastUpdated: new Date().toISOString() },
          },
          {
            trainNumber: '1005',
            trainName: 'Podi Menike',
            trainType: 'Express',
            journeyDate: monday,
            originStation: 'Colombo Fort',
            destinationStation: 'Kandy',
            departureTime: '05:55',
            arrivalTime: '08:50',
            operationalStatus: { state: 'Running', verified: true, source: 'Partner Feed', lastUpdated: new Date().toISOString() },
          },
        ],
      }),
    });

    const res = await tripSearchService.searchTrips(
      { from: 'Colombo Fort', to: 'Kandy', date: monday },
      { fetchImpl: mockFetchWithDuplicates }
    );
    assert.equal(res.journeys.length, 1);
    assert.equal(res.journeys[0].operationalStatus.state, 'Running');
    assert.equal(res.journeys[0].operationalStatus.verified, true);
  });
});
