import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { escapeRegex, buildSafeRegex, sanitizeSearchInput, MAX_SEARCH_LENGTH } from '../src/utils/regex.js';
import { getAllowedOrigins, isOriginAllowed } from '../src/config/corsConfig.js';
import {
  passengerLoginRateLimiter,
  passengerRegisterRateLimiter,
  issueCreateRateLimiter,
} from '../src/middleware/rateLimiter.js';
import { adminLoginRateLimiter } from '../src/routes/adminRoutes.js';

process.env.NODE_ENV = 'test';

describe('Phase 4 API Security Hardening (AUD-006, AUD-007, AUD-008, AUD-009)', () => {
  let app;
  let server;
  let baseUrl;

  before(async () => {
    const mod = await import('../src/server.js');
    app = mod.app;
    server = app.listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(() => {
    passengerLoginRateLimiter._reset();
    passengerRegisterRateLimiter._reset();
    adminLoginRateLimiter._reset();
    issueCreateRateLimiter._reset();
    if (server) server.close();
  });

  // ==================== AUD-006: CORS ====================

  it('AUD-006 (CORS): Accepts approved dev origins, rejects untrusted origins, and enforces strict production origins', async () => {
    // Approved local dev origin
    const okRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'http://localhost:5174' },
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('access-control-allow-origin'), 'http://localhost:5174');
    assert.equal(okRes.headers.get('access-control-allow-credentials'), 'true');

    // Untrusted external origin receives NO ACAO header
    const badRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://untrusted-site.example' },
    });
    assert.equal(badRes.headers.get('access-control-allow-origin'), null);

    // Missing Origin header allowed for server-to-server / health checks
    const noOriginRes = await fetch(`${baseUrl}/health`);
    assert.equal(noOriginRes.status, 200);

    // Production origin policy check (strict allowlist, no wildcard, no localhost)
    const prevEnv = process.env.NODE_ENV;
    const prevOrigins = process.env.CLIENT_ORIGINS;
    const prevUrl = process.env.CLIENT_URL;
    try {
      process.env.NODE_ENV = 'production';
      process.env.CLIENT_ORIGINS = 'https://traintrack.example.com, *';
      delete process.env.CLIENT_URL;

      const allowed = getAllowedOrigins();
      assert.deepEqual(allowed, ['https://traintrack.example.com']);
      assert.equal(isOriginAllowed('https://traintrack.example.com'), true);
      assert.equal(isOriginAllowed('http://localhost:5174'), false);
      assert.equal(isOriginAllowed('https://evil.example.com'), false);
      assert.equal(isOriginAllowed('*'), false);
    } finally {
      process.env.NODE_ENV = prevEnv;
      if (prevOrigins === undefined) delete process.env.CLIENT_ORIGINS;
      else process.env.CLIENT_ORIGINS = prevOrigins;
      if (prevUrl === undefined) delete process.env.CLIENT_URL;
      else process.env.CLIENT_URL = prevUrl;
    }
  });

  // ==================== AUD-007: REGEX PROTECTION ====================

  it('AUD-007 (Regex): Escapes metacharacters, rejects invalid types & oversized inputs, and prevents ReDoS', () => {
    // Normal literal match
    const normalRx = buildSafeRegex('Colombo Fort');
    assert.equal(normalRx.test('colombo fort station'), true);

    // Literal special characters escaped properly
    const literalSpecial = buildSafeRegex('Colombo (Fort) [1]+.?*');
    assert.equal(literalSpecial.test('Colombo (Fort) [1]+.?*'), true);
    assert.equal(literalSpecial.test('Colombo Fort 111'), false);

    // Empty / whitespace returns null
    assert.equal(buildSafeRegex('   '), null);
    assert.equal(buildSafeRegex(undefined), null);

    // Long search string (> 100 chars) rejected with 400
    assert.throws(
      () => sanitizeSearchInput('a'.repeat(MAX_SEARCH_LENGTH + 1)),
      (err) => err.statusCode === 400
    );

    // Invalid input types (e.g. NoSQL object / array) rejected with 400
    assert.throws(
      () => escapeRegex({ $ne: '' }),
      (err) => err.statusCode === 400
    );
    assert.throws(
      () => escapeRegex(['a', 'b']),
      (err) => err.statusCode === 400
    );

    // Classic ReDoS pattern treated purely as literal string -> executes in < 5ms
    const redosRx = buildSafeRegex('(a+)+$');
    const start = performance.now();
    const matched = redosRx.test(`${'a'.repeat(50000)}!`);
    const elapsed = performance.now() - start;
    assert.equal(matched, false);
    assert.ok(elapsed < 50, `Expected fast literal match, took ${elapsed}ms`);
  });

  // ==================== AUD-008: RATE LIMITING & PROXY TRUST ====================

  it('AUD-008 (Rate Limiting): Enforces HTTP 429 on passenger login, register, admin login, and public writes', async () => {
    assert.equal(app.get('trust proxy'), 1);

    // Reset limiters for isolated test
    passengerLoginRateLimiter._reset();
    passengerRegisterRateLimiter._reset();
    adminLoginRateLimiter._reset();
    issueCreateRateLimiter._reset();

    // Passenger login: 10 allowed attempts, 11th returns 429
    let lastStatus = 0;
    for (let i = 0; i < 11; i++) {
      const res = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ratelimit-test@example.com', password: '' }),
      });
      lastStatus = res.status;
      if (i < 10) {
        assert.notEqual(res.status, 429);
        assert.equal(res.headers.get('x-ratelimit-limit'), '10');
      } else {
        assert.equal(res.status, 429);
        assert.ok(Number(res.headers.get('retry-after')) >= 1);
      }
    }
    assert.equal(lastStatus, 429);

    // Passenger register: 8 allowed, 9th returns 429
    for (let i = 0; i < 9; i++) {
      const res = await fetch(`${baseUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: 'A', email: 'bad', password: '123' }),
      });
      if (i < 8) assert.notEqual(res.status, 429);
      else assert.equal(res.status, 429);
    }

    // Admin login: independent limiter, 10 allowed, 11th returns 429
    for (let i = 0; i < 11; i++) {
      const res = await fetch(`${baseUrl}/admin/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'admintrain', password: '' }),
      });
      if (i < 10) assert.notEqual(res.status, 429);
      else assert.equal(res.status, 429);
    }

    // Public write endpoint (POST /api/issues): 15 allowed, 16th returns 429
    for (let i = 0; i < 16; i++) {
      const res = await fetch(`${baseUrl}/issues`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issueType: 'INVALID' }),
      });
      if (i < 15) assert.notEqual(res.status, 429);
      else assert.equal(res.status, 429);
    }
  });

  // ==================== AUD-009: SECURITY HEADERS & REQUEST SIZE LIMITS ====================

  it('AUD-009 (Headers & Body Limits): Sets security headers, removes X-Powered-By, rejects oversized & invalid JSON', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin');
    assert.equal(res.headers.get('cross-origin-resource-policy'), 'cross-origin');
    assert.ok(res.headers.get('content-security-policy')?.includes("default-src 'none'"));

    // Production HSTS check
    const prevEnv = process.env.NODE_ENV;
    try {
      process.env.NODE_ENV = 'production';
      const prodRes = await fetch(`${baseUrl}/health`);
      assert.ok(prodRes.headers.get('strict-transport-security')?.includes('max-age=31536000'));
    } finally {
      process.env.NODE_ENV = prevEnv;
    }

    // Oversized JSON payload (> 100kb) rejected with 413
    const hugeBody = JSON.stringify({ data: 'x'.repeat(120 * 1024) });
    const tooLargeRes = await fetch(`${baseUrl}/health`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: hugeBody,
    });
    assert.equal(tooLargeRes.status, 413);

    // Malformed JSON rejected with 400
    const badJsonRes = await fetch(`${baseUrl}/issues`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"broken": ',
    });
    assert.equal(badJsonRes.status, 400);
  });
});
