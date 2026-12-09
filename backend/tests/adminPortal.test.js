import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { ensureInitialAdmin } from '../src/seed/initAdmin.js';
import { TransportIssue } from '../src/models/TransportIssue.js';

process.env.NODE_ENV = 'test';
process.env.ADMIN_INITIAL_USERNAME = 'admintrain';
process.env.ADMIN_INITIAL_PASSWORD = 'train@123';

describe('TrainTrack Admin Portal End-to-End API', () => {
  let mongod;
  let server;
  let baseUrl;
  let adminToken;
  let passengerToken;
  let passengerId;
  let trainId;
  let stationAId;
  let stationBId;
  let routeId;
  let fareId;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    const { app } = await import('../src/server.js');
    server = app.listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('1. Provisions initial administrator once and never overwrites password on re-run', async () => {
    const first = await ensureInitialAdmin();
    assert.equal(first.created, true);

    process.env.ADMIN_INITIAL_PASSWORD = 'different-password-should-not-overwrite';
    const second = await ensureInitialAdmin();
    assert.equal(second.created, false);
  });

  it('2. Authenticates admin with initial credentials and rejects invalid credentials', async () => {
    const badRes = await fetch(`${baseUrl}/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admintrain', password: 'wrong-password' }),
    });
    assert.equal(badRes.status, 401);

    const okRes = await fetch(`${baseUrl}/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admintrain', password: 'train@123' }),
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.admin.username, 'admintrain');
    assert.equal(body.data.admin.role, 'ADMIN');
    assert.equal(body.data.admin.passwordHash, undefined);
    adminToken = body.data.token;
  });

  it('3. Blocks unauthenticated (401) and passenger accounts (403) from admin routes', async () => {
    const unauth = await fetch(`${baseUrl}/admin/dashboard`);
    assert.equal(unauth.status, 401);

    // Register a normal passenger
    const reg = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Test Passenger',
        email: 'passenger@example.com',
        password: 'PassengerPassword123',
      }),
    });
    assert.equal(reg.status, 201);
    const regBody = await reg.json();
    passengerToken = regBody.data.token;
    passengerId = regBody.data.user.id;

    // Passenger attempting admin login must fail with 403
    const passAdminLogin = await fetch(`${baseUrl}/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'passenger@example.com', password: 'PassengerPassword123' }),
    });
    assert.equal(passAdminLogin.status, 403);

    // Passenger token accessing admin dashboard must fail with 403
    const forbidden = await fetch(`${baseUrl}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${passengerToken}` },
    });
    assert.equal(forbidden.status, 403);
  });

  it('4. Train, Station, Route, Schedule, and Fare management work end-to-end with reference protection', async () => {
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // Create Train
    const tRes = await fetch(`${baseUrl}/admin/trains`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        trainNumber: '1099',
        trainName: 'Admin Express',
        trainType: 'Express',
      }),
    });
    assert.equal(tRes.status, 201);
    trainId = (await tRes.json()).data._id;

    // Create two Stations
    const s1Res = await fetch(`${baseUrl}/admin/stations`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Colombo Fort Admin',
        code: 'CFA',
        city: 'Colombo',
        province: 'Western',
        latitude: 6.9337,
        longitude: 79.8501,
      }),
    });
    assert.equal(s1Res.status, 201);
    stationAId = (await s1Res.json()).data._id;

    const s2Res = await fetch(`${baseUrl}/admin/stations`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Kandy Admin',
        code: 'KDA',
        city: 'Kandy',
        province: 'Central',
        latitude: 7.2896,
        longitude: 80.6324,
      }),
    });
    assert.equal(s2Res.status, 201);
    stationBId = (await s2Res.json()).data._id;

    // Create Route referencing stations
    const rRes = await fetch(`${baseUrl}/admin/routes`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        routeCode: 'ADM-01',
        routeName: 'Colombo - Kandy Admin',
        trainId,
        originStation: stationAId,
        destinationStation: stationBId,
        duration: '2h 45m',
        distance: 120,
        stops: [
          { station: stationAId, stopOrder: 1, distanceFromOrigin: 0 },
          { station: stationBId, stopOrder: 2, distanceFromOrigin: 120 },
        ],
      }),
    });
    assert.equal(rRes.status, 201);
    routeId = (await rRes.json()).data._id;

    // Attempting to deactivate referenced station without forceDeactivate returns 409
    const blockedDeact = await fetch(`${baseUrl}/admin/stations/${stationAId}/active`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ active: false }),
    });
    assert.equal(blockedDeact.status, 409);

    // Create Schedule
    const schRes = await fetch(`${baseUrl}/admin/schedules`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        trainId,
        routeId,
        departureTime: '07:00',
        arrivalTime: '09:45',
        operatingDays: ['DAILY'],
      }),
    });
    assert.equal(schRes.status, 201);

    // Fare CRUD
    const fRes = await fetch(`${baseUrl}/admin/fares`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        originStation: stationAId,
        destinationStation: stationBId,
        trainClass: 'SECOND',
        passengerType: 'ADULT',
        amount: 600,
      }),
    });
    assert.equal(fRes.status, 201);
    fareId = (await fRes.json()).data._id;

    const fUpd = await fetch(`${baseUrl}/admin/fares/${fareId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ amount: 650 }),
    });
    assert.equal(fUpd.status, 200);
    assert.equal((await fUpd.json()).data.amount, 650);

    const fDel = await fetch(`${baseUrl}/admin/fares/${fareId}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    assert.equal(fDel.status, 200);
  });

  it('5. Dashboard statistics, passenger suspension, issue lifecycle, password change, and audit logs', async () => {
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };

    // Dashboard stats reflect actual MongoDB counts
    const dashRes = await fetch(`${baseUrl}/admin/dashboard`, { headers: authHeaders });
    assert.equal(dashRes.status, 200);
    const dash = (await dashRes.json()).data;
    assert.equal(dash.stats.totalPassengers, 1);
    assert.equal(dash.stats.totalTrains, 1);
    assert.equal(dash.stats.totalStations, 2);
    assert.equal(dash.stats.totalRoutes, 1);
    assert.equal(dash.stats.totalSchedules, 1);

    // Suspend passenger & verify suspended passenger cannot sign in
    const susRes = await fetch(`${baseUrl}/admin/passengers/${passengerId}/status`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status: 'SUSPENDED' }),
    });
    assert.equal(susRes.status, 200);

    const blockedLogin = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'passenger@example.com', password: 'PassengerPassword123' }),
    });
    assert.equal(blockedLogin.status, 403);

    // Issue lifecycle update with admin note
    const issue = await TransportIssue.create({
      reportId: 'TT-9901',
      issueType: 'TRAIN_DELAY',
      description: 'Signal delay near Rambukkana',
      severity: 'HIGH',
      status: 'UNDER_REVIEW',
    });

    const issueUpd = await fetch(`${baseUrl}/admin/issues/${issue._id}/status`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        status: 'IN_PROGRESS',
        adminNote: 'Dispatched signal engineering team.',
      }),
    });
    assert.equal(issueUpd.status, 200);
    const issueBody = (await issueUpd.json()).data;
    assert.equal(issueBody.status, 'IN_PROGRESS');
    assert.equal(issueBody.adminNotes.length, 1);

    // Change admin password (requires current password)
    const wrongCur = await fetch(`${baseUrl}/admin/auth/change-password`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ currentPassword: 'wrong', newPassword: 'NewAdminPassword123' }),
    });
    assert.equal(wrongCur.status, 401);

    const changeOk = await fetch(`${baseUrl}/admin/auth/change-password`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ currentPassword: 'train@123', newPassword: 'NewAdminPassword123' }),
    });
    assert.equal(changeOk.status, 200);
    const changeBody = await changeOk.json();
    assert.ok(changeBody.data.token);
    assert.equal(changeBody.data.admin.mustChangePassword, false);

    // Previous token must be invalidated after password change (AUD-010)
    const staleRes = await fetch(`${baseUrl}/admin/audit-logs`, { headers: authHeaders });
    assert.equal(staleRes.status, 401);

    // Verify audit logs recorded actions using the rotated token
    const rotatedHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${changeBody.data.token}`,
    };
    const auditRes = await fetch(`${baseUrl}/admin/audit-logs`, { headers: rotatedHeaders });
    assert.equal(auditRes.status, 200);
    const auditItems = (await auditRes.json()).data;
    assert.ok(auditItems.length >= 5);
  });
});
