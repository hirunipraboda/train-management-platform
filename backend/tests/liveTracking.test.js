import { describe, it, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';

import { TrainLocation } from '../src/models/TrainLocation.js';
import { TrainOperationalUpdate } from '../src/models/TrainOperationalUpdate.js';
import { trackingService } from '../src/services/tracking/trackingService.js';
import { evaluateFreshness, FRESHNESS_STATES } from '../src/services/tracking/trackingFreshnessService.js';
import { normalizeTrackingRecord } from '../src/services/tracking/trackingDataNormalizer.js';
import { simulationProvider } from '../src/services/tracking/providers/simulationProvider.js';
import { signAuthToken } from '../src/middleware/authMiddleware.js';
import { ROLES } from '../src/utils/constants.js';

let replset;
let server;
let baseUrl;
let adminToken;
let passengerToken;

describe('Real-Data-Powered Live Railway Tracking System', () => {
  before(async () => {
    replset = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
      instanceOpts: [{ launchTimeout: 30000 }],
    });
    await mongoose.connect(replset.getUri());

    const { app } = await import('../src/server.js');
    server = app.listen(0);
    baseUrl = `http://127.0.0.1:${server.address().port}/api`;
    adminToken = signAuthToken({ id: 'admin-gps', role: ROLES.ADMIN });
    passengerToken = signAuthToken({ id: 'user-1', role: ROLES.PASSENGER });
  });

  afterEach(async () => {
    delete process.env.ENABLE_TRACKING_SIMULATION;
    delete process.env.GPS_PROVIDER_URL;
    delete process.env.GPS_PROVIDER_API_KEY;
    process.env.NODE_ENV = 'test';
  });

  after(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (replset) await replset.stop();
  });

  it('1. Empty tracking data returns [] and trackingAvailable: false (no silent simulation)', async () => {
    const trainsRes = await fetch(`${baseUrl}/tracking/trains`);
    assert.equal(trainsRes.status, 200);
    const trainsBody = await trainsRes.json();
    assert.deepEqual(trainsBody.data, []);

    const statusRes = await fetch(`${baseUrl}/tracking/status`);
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.data.trackingAvailable, false);
    assert.equal(statusBody.data.simulationEnabled, false);
    assert.equal(statusBody.data.mode, 'UNCONFIGURED');
  });

  it('2. Provider authentication: rejects unauthenticated (401) and passenger role (403)', async () => {
    const payload = {
      trainNumber: '1015',
      latitude: 7.0917,
      longitude: 79.9997,
      sourceTimestamp: new Date().toISOString(),
    };

    const unauth = await fetch(`${baseUrl}/tracking/ingest/gps`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    assert.equal(unauth.status, 401);

    const forbidden = await fetch(`${baseUrl}/tracking/ingest/gps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${passengerToken}`,
      },
      body: JSON.stringify(payload),
    });
    assert.equal(forbidden.status, 403);
  });

  it('3. Actual GPS data ingestion & invalid GPS coordinate rejection', async () => {
    // Reject invalid latitude > 90
    const badRes = await fetch(`${baseUrl}/tracking/ingest/gps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trainNumber: '1015',
        latitude: 120.5,
        longitude: 79.85,
        sourceTimestamp: new Date().toISOString(),
      }),
    });
    assert.equal(badRes.status, 400);

    // Valid GPS ingestion
    const nowIso = new Date().toISOString();
    const okRes = await fetch(`${baseUrl}/tracking/ingest/gps`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        trainNumber: '1015',
        trainName: 'Udarata Menike',
        routeId: 'route-main',
        latitude: 7.0917,
        longitude: 79.9997,
        speed: 64,
        direction: 45,
        gpsAccuracy: 5,
        source: 'Authorized Locomotive GPS',
        sourceTimestamp: nowIso,
      }),
    });
    assert.equal(okRes.status, 201);

    const listRes = await fetch(`${baseUrl}/tracking/trains`);
    const listBody = await listRes.json();
    assert.equal(listBody.data.length, 1);
    assert.equal(listBody.data[0].locationType, 'GPS');
    assert.equal(listBody.data[0].freshness, FRESHNESS_STATES.FRESH);
    assert.equal(listBody.data[0].speed, 64);
  });

  it('4 & 5. Duplicate updates are skipped and out-of-order timestamps are rejected (409)', async () => {
    const t2 = new Date(Date.now() + 5000).toISOString();
    const t1 = new Date(Date.now() - 60000).toISOString();

    const first = await trackingService.ingestGpsUpdate({
      trainNumber: '1005',
      latitude: 7.2906,
      longitude: 80.6337,
      sourceTimestamp: t2,
      source: 'Authorized Locomotive GPS',
    });
    assert.equal(first.duplicate, false);

    // Duplicate exact update -> duplicate: true, no new DB record
    const dup = await trackingService.ingestGpsUpdate({
      trainNumber: '1005',
      latitude: 7.2906,
      longitude: 80.6337,
      sourceTimestamp: t2,
      source: 'Authorized Locomotive GPS',
    });
    assert.equal(dup.duplicate, true);
    assert.equal(await TrainLocation.countDocuments({ trainNumber: '1005' }), 1);

    // Out-of-order older timestamp -> 409 Conflict
    await assert.rejects(
      () =>
        trackingService.ingestGpsUpdate({
          trainNumber: '1005',
          latitude: 7.1,
          longitude: 80.1,
          sourceTimestamp: t1,
          source: 'Authorized Locomotive GPS',
        }),
      (err) => err.statusCode === 409
    );
  });

  it('6. Stale GPS readings are flagged as STALE by freshness service', () => {
    const oldTs = new Date(Date.now() - 20 * 60 * 1000).toISOString(); // 20 mins ago
    const res = evaluateFreshness(oldTs, 'GPS');
    assert.equal(res.freshness, FRESHNESS_STATES.STALE);
    assert.ok(res.ageSeconds >= 1200);
  });

  it('7 & 8. Provider timeout & disconnection preserve last valid DB reading without fabrication', async () => {
    process.env.GPS_PROVIDER_URL = 'https://gps.example.com/feed';

    const failingFetch = async () => {
      throw new Error('ETIMEDOUT');
    };

    const syncResult = await trackingService.syncFromConfiguredProviders({ fetchImpl: failingFetch });
    assert.equal(syncResult.errors.length, 1);
    assert.equal(syncResult.ingestedCount, 0);

    // Last valid DB readings from earlier tests remain preserved
    const trains = await trackingService.getTrackedTrains();
    assert.ok(trains.length >= 2);
  });

  it('9 & 10. Station-reported positions & GPS vs estimated position labels', async () => {
    const nowIso = new Date().toISOString();
    const opRes = await trackingService.ingestOperationalUpdate({
      trainNumber: '8056',
      trainName: 'Ruhunu Kumari',
      operationalStatus: 'DELAYED',
      delayMinutes: 15,
      currentStation: 'Galle',
      nextStation: 'Matara',
      source: 'Station Master Log',
      sourceTimestamp: nowIso,
    });
    assert.equal(opRes.duplicate, false);

    const tracked = await trackingService.getTrainTracking('8056');
    assert.equal(tracked.locationType, 'STATION_REPORTED');
    assert.equal(tracked.operationalStatus, 'DELAYED');
    assert.equal(tracked.delayMinutes, 15);
    assert.equal(tracked.currentStation, 'Galle');
    assert.equal(tracked.latitude, 6.0367);

    // Normalizer never fabricates missing fields
    const unknown = normalizeTrackingRecord({ trainNumber: '9999' });
    assert.equal(unknown.locationType, 'UNKNOWN');
    assert.equal(unknown.latitude, null);
    assert.equal(unknown.speed, null);
  });

  it('11. Production simulation restrictions: simulation is strictly blocked when NODE_ENV=production', async () => {
    process.env.NODE_ENV = 'production';
    process.env.ENABLE_TRACKING_SIMULATION = 'true';

    assert.equal(simulationProvider.isConfigured(), false);
    await assert.rejects(
      () => simulationProvider.fetchUpdates(),
      (err) => err.statusCode === 403
    );
  });

  it('12. History & operational updates endpoints return persisted records', async () => {
    const histRes = await fetch(`${baseUrl}/tracking/trains/1015/history`);
    assert.equal(histRes.status, 200);
    const histBody = await histRes.json();
    assert.ok(histBody.data.length >= 1);

    const updRes = await fetch(`${baseUrl}/tracking/updates`);
    assert.equal(updRes.status, 200);
    const updBody = await updRes.json();
    assert.ok(updBody.data.length >= 1);
  });
});
