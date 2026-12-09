import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { signAuthToken } from '../src/middleware/authMiddleware.js';

process.env.NODE_ENV = 'test';

describe('Passenger Authentication & Session Validation', () => {
  let mongod;
  let server;
  let baseUrl;
  let userToken;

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

  it('1. Registers a new passenger, returns JWT and safe user object (no passwordHash)', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Nimali Perera',
        email: 'nimali@example.com',
        phone: '+94 77 555 1234',
        password: 'StrongPassword123',
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.user.fullName, 'Nimali Perera');
    assert.equal(body.data.user.email, 'nimali@example.com');
    assert.equal(body.data.user.passwordHash, undefined);
    userToken = body.data.token;
  });

  it('2. Rejects duplicate email registration with 409', async () => {
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Duplicate User',
        email: 'nimali@example.com',
        password: 'AnotherPassword123',
      }),
    });
    assert.equal(res.status, 409);
  });

  it('3. Signs in with valid credentials and rejects wrong password (401)', async () => {
    const badRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nimali@example.com',
        password: 'WrongPassword999',
      }),
    });
    assert.equal(badRes.status, 401);

    const okRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nimali@example.com',
        password: 'StrongPassword123',
      }),
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.ok(body.data.token);
    assert.equal(body.data.user.email, 'nimali@example.com');
    userToken = body.data.token;
  });

  it('4. Validates active session via /api/auth/me and rejects missing/invalid/expired tokens (401)', async () => {
    const okRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(okRes.status, 200);
    const okBody = await okRes.json();
    assert.equal(okBody.data.user.fullName, 'Nimali Perera');

    const noTokenRes = await fetch(`${baseUrl}/auth/me`);
    assert.equal(noTokenRes.status, 401);

    const invalidTokenRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    assert.equal(invalidTokenRes.status, 401);

    const expiredToken = signAuthToken({ sub: okBody.data.user.id, email: 'nimali@example.com' }, -10);
    const expiredRes = await fetch(`${baseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);
  });

  it('5. Signs out cleanly via /api/auth/logout', async () => {
    const res = await fetch(`${baseUrl}/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(res.status, 200);
  });
});
