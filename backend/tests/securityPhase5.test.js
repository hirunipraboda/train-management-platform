import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import {
  signAuthToken,
  verifyAuthToken,
  PASSENGER_TOKEN_TTL_SECONDS,
  ADMIN_TOKEN_TTL_SECONDS,
} from '../src/utils/jwt.js';
import { requireAuth, requireRole } from '../src/middleware/authMiddleware.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { connectDB } from '../src/config/db.js';
import { runInTransaction } from '../src/utils/transactionHelper.js';
import { ROLES } from '../src/utils/constants.js';

process.env.NODE_ENV = 'test';

const createMockRes = () => {
  const headers = {};
  return {
    statusCode: 200,
    body: null,
    headers,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
};

describe('Phase 5 Authentication Session Security & Database Reliability (AUD-010, AUD-011, AUD-012)', () => {
  let app;
  let shutdownGracefully;
  let server;
  let baseUrl;

  before(async () => {
    const mod = await import('../src/server.js');
    app = mod.app;
    shutdownGracefully = mod.shutdownGracefully;
    server = app.listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(() => {
    if (server) server.close();
  });

  // ==================== AUD-010: JWT SESSION SECURITY ====================

  it('AUD-010: Enforces shorter admin TTL, tokenVersion revocation on logout/password-change, missing tv, and suspended accounts', async () => {
    // 1. Shorter admin TTL than passenger TTL
    assert.ok(ADMIN_TOKEN_TTL_SECONDS < PASSENGER_TOKEN_TTL_SECONDS);
    assert.equal(ADMIN_TOKEN_TTL_SECONDS, 4 * 60 * 60);
    assert.equal(PASSENGER_TOKEN_TTL_SECONDS, 24 * 60 * 60);

    // 2. Expired token rejected
    const expired = signAuthToken({ sub: new mongoose.Types.ObjectId().toString(), tv: 0 }, -5);
    assert.throws(() => verifyAuthToken(expired), /expired/i);

    // Stub mongoose readyState=1 and User.findById in memory for isolated unit verification
    const userId = new mongoose.Types.ObjectId();
    const mockUser = {
      _id: userId,
      email: 'session@example.com',
      role: ROLES.PASSENGER,
      status: 'ACTIVE',
      tokenVersion: 1,
      passwordChangedAt: null,
    };

    const origFindById = User.findById;
    const origReadyDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    User.findById = async (id) => (String(id) === String(userId) ? mockUser : null);

    try {
      // Valid token with matching tv passes requireAuth
      const validToken = signAuthToken({ sub: userId.toString(), role: ROLES.PASSENGER, tv: 1 });
      let nextCalled = false;
      const reqOk = { headers: { authorization: `Bearer ${validToken}` } };
      const resOk = createMockRes();
      await requireAuth(reqOk, resOk, () => {
        nextCalled = true;
      });
      assert.equal(nextCalled, true);
      assert.equal(reqOk.user.email, 'session@example.com');

      // Passenger token rejected by ADMIN role guard (403)
      const resAdminGuard = createMockRes();
      let adminNext = false;
      requireRole(ROLES.ADMIN)(reqOk, resAdminGuard, () => {
        adminNext = true;
      });
      assert.equal(adminNext, false);
      assert.equal(resAdminGuard.statusCode, 403);

      // Missing tv claim rejected (401)
      const missingTvToken = signAuthToken({ sub: userId.toString(), role: ROLES.PASSENGER });
      const resMissingTv = createMockRes();
      await requireAuth({ headers: { authorization: `Bearer ${missingTvToken}` } }, resMissingTv, () => {});
      assert.equal(resMissingTv.statusCode, 401);

      // Simulate logout / password change incrementing tokenVersion -> old token rejected (401)
      mockUser.tokenVersion = 2;
      const resRevoked = createMockRes();
      await requireAuth({ headers: { authorization: `Bearer ${validToken}` } }, resRevoked, () => {});
      assert.equal(resRevoked.statusCode, 401);

      // New token with updated tv=2 passes until account is suspended
      const rotatedToken = signAuthToken({ sub: userId.toString(), role: ROLES.PASSENGER, tv: 2 });
      mockUser.status = 'SUSPENDED';
      const resSuspended = createMockRes();
      await requireAuth({ headers: { authorization: `Bearer ${rotatedToken}` } }, resSuspended, () => {});
      assert.equal(resSuspended.statusCode, 401);
    } finally {
      User.findById = origFindById;
      if (origReadyDesc) Object.defineProperty(mongoose.connection, 'readyState', origReadyDesc);
      else delete mongoose.connection.readyState;
    }
  });

  // ==================== AUD-011: PRODUCTION ERROR HANDLING ====================

  it('AUD-011: Masks stack traces & raw DB errors in production while preserving safe validation errors and requestId', () => {
    const prevEnv = process.env.NODE_ENV;
    const fakeReq = { method: 'GET', originalUrl: '/api/test', requestId: 'req-audit-123' };

    try {
      // Production mode: unexpected 500 error masked
      process.env.NODE_ENV = 'production';
      const res500 = createMockRes();
      const dbErr = new Error('MongoServerError: E11000 internal collection path /srv/app/db');
      dbErr.name = 'MongoServerError';
      errorHandler(dbErr, fakeReq, res500, () => {});
      assert.equal(res500.statusCode, 500);
      assert.equal(res500.body.requestId, 'req-audit-123');
      assert.equal(res500.body.stack, undefined);
      assert.equal(res500.body.message.includes('MongoServerError'), false);
      assert.equal(res500.body.message.includes('/srv/app'), false);

      // Production mode: Mongoose duplicate key hides internal field name
      const resDup = createMockRes();
      errorHandler({ code: 11000, keyValue: { internal_secret_idx: 'x' } }, fakeReq, resDup, () => {});
      assert.equal(resDup.statusCode, 409);
      assert.equal(resDup.body.message.includes('internal_secret_idx'), false);

      // Production mode: ValidationError preserves safe user-facing validation messages
      const resVal = createMockRes();
      errorHandler(
        { name: 'ValidationError', errors: { email: { message: 'Please provide a valid email address' } } },
        fakeReq,
        resVal,
        () => {}
      );
      assert.equal(resVal.statusCode, 400);
      assert.equal(resVal.body.message, 'Please provide a valid email address');

      // Development mode: retains helpful message for debugging
      process.env.NODE_ENV = 'development';
      const resDev = createMockRes();
      errorHandler(new Error('Detailed dev diagnostic message'), fakeReq, resDev, () => {});
      assert.equal(resDev.statusCode, 500);
      assert.equal(resDev.body.message, 'Detailed dev diagnostic message');
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });

  // ==================== AUD-012: DB RELIABILITY, READINESS & TRANSACTIONS ====================

  it('AUD-012: Readiness reflects real DB state (503 disconnected / 200 connected) and startup fails fast in production', async () => {
    // Liveness always 200 + X-Request-Id present
    const liveRes = await fetch(`${baseUrl}/health`);
    assert.equal(liveRes.status, 200);
    assert.ok(liveRes.headers.get('x-request-id'));

    // Readiness when disconnected -> 503
    const origReadyDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    try {
      Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true });
      const notReadyRes = await fetch(`${baseUrl}/health/ready`);
      assert.equal(notReadyRes.status, 503);
      const notReadyBody = await notReadyRes.json();
      assert.equal(notReadyBody.status, 'not_ready');
      assert.equal(notReadyBody.database, 'disconnected');

      // Readiness when connected -> 200
      Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
      const readyRes = await fetch(`${baseUrl}/health/ready`);
      assert.equal(readyRes.status, 200);
      const readyBody = await readyRes.json();
      assert.equal(readyBody.status, 'ready');
      assert.equal(readyBody.database, 'connected');
    } finally {
      if (origReadyDesc) Object.defineProperty(mongoose.connection, 'readyState', origReadyDesc);
      else delete mongoose.connection.readyState;
    }

    // Production connectDB fails fast when MONGODB_URI is missing
    const prevEnv = process.env.NODE_ENV;
    const prevUri = process.env.MONGODB_URI;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.MONGODB_URI;
      await assert.rejects(() => connectDB(), /FATAL: MONGODB_URI/);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevUri === undefined) delete process.env.MONGODB_URI;
      else process.env.MONGODB_URI = prevUri;
    }

    // Graceful shutdown helper closes mock server cleanly
    let closed = false;
    await shutdownGracefully({ close: (cb) => { closed = true; cb(); } }, 'TEST');
    assert.equal(closed, true);
  });

  it('AUD-012: Transactions fail safely (503) in production on standalone MongoDB, while allowing dev fallback', async () => {
    const origStartSession = mongoose.startSession;
    const prevEnv = process.env.NODE_ENV;

    mongoose.startSession = async () => ({
      async withTransaction() {
        const err = new Error('Transaction numbers are only allowed on a replica set member or mongos');
        err.code = 20;
        throw err;
      },
      async endSession() {},
    });

    try {
      // Production must NOT fall back silently
      process.env.NODE_ENV = 'production';
      await assert.rejects(
        () => runInTransaction(async () => 'should-not-run'),
        (err) => err.statusCode === 503 && /transactions are required in production/i.test(err.message)
      );

      // Development/test allows fallback with warning
      process.env.NODE_ENV = 'development';
      const val = await runInTransaction(async (session) => {
        assert.equal(session, null);
        return 'dev-fallback-ok';
      });
      assert.equal(val, 'dev-fallback-ok');
    } finally {
      mongoose.startSession = origStartSession;
      process.env.NODE_ENV = prevEnv;
    }
  });
});
