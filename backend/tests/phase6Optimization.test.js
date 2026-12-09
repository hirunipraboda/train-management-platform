import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { parsePagination, buildPaginationMeta, DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../src/utils/pagination.js';
import { Booking } from '../src/models/Booking.js';
import { Feedback } from '../src/models/Feedback.js';
import { TransportIssue } from '../src/models/TransportIssue.js';
import { signAuthToken } from '../src/middleware/authMiddleware.js';
import { ROLES } from '../src/utils/constants.js';

process.env.NODE_ENV = 'test';

const hasIndexKey = (schema, expectedKey) => {
  const expectedJson = JSON.stringify(expectedKey);
  return schema.indexes().some(([fields]) => JSON.stringify(fields) === expectedJson);
};

const hasDuplicateIndexKeys = (schema) => {
  const seen = new Set();
  for (const [fields] of schema.indexes()) {
    const key = JSON.stringify(fields);
    if (seen.has(key)) return key;
    seen.add(key);
  }
  return null;
};

describe('Phase 6 Database Indexing, Pagination & Query Optimization (AUD-013, AUD-014)', () => {
  let server;
  let baseUrl;

  before(async () => {
    const { app } = await import('../src/server.js');
    server = app.listen(0);
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}/api`;
  });

  after(() => {
    if (server) server.close();
  });

  it('AUD-013: Defines required compound/single indexes on Booking, Feedback, and TransportIssue with zero duplicates', () => {
    // Booking indexes
    assert.equal(hasIndexKey(Booking.schema, { user: 1, createdAt: -1 }), true);
    assert.equal(hasIndexKey(Booking.schema, { 'passengerDetails.email': 1, createdAt: -1 }), true);
    assert.equal(hasIndexKey(Booking.schema, { travelDate: 1, bookingStatus: 1 }), true);
    assert.equal(hasIndexKey(Booking.schema, { createdAt: -1 }), true);
    assert.equal(hasDuplicateIndexKeys(Booking.schema), null);

    // Feedback indexes
    assert.equal(hasIndexKey(Feedback.schema, { trainId: 1, createdAt: -1 }), true);
    assert.equal(hasIndexKey(Feedback.schema, { rating: 1, createdAt: -1 }), true);
    assert.equal(hasIndexKey(Feedback.schema, { createdAt: -1 }), true);
    assert.equal(hasDuplicateIndexKeys(Feedback.schema), null);

    // TransportIssue indexes
    assert.equal(hasIndexKey(TransportIssue.schema, { status: 1, severity: 1, createdAt: -1 }), true);
    assert.equal(hasIndexKey(TransportIssue.schema, { issueType: 1, createdAt: -1 }), true);
    assert.equal(hasIndexKey(TransportIssue.schema, { createdAt: -1 }), true);
    assert.equal(hasDuplicateIndexKeys(TransportIssue.schema), null);
  });

  it('AUD-014: parsePagination & buildPaginationMeta enforce defaults, max limit, and reject invalid/injected inputs', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: DEFAULT_PAGE_LIMIT, skip: 0 });
    assert.deepEqual(parsePagination({ page: '3', limit: '15' }), { page: 3, limit: 15, skip: 30 });

    // Oversized limit clamped to MAX_PAGE_LIMIT (100)
    assert.deepEqual(parsePagination({ page: '2', limit: '99999' }), {
      page: 2,
      limit: MAX_PAGE_LIMIT,
      skip: MAX_PAGE_LIMIT,
    });

    // Negative / zero / NaN / object injection safely fall back to defaults
    assert.deepEqual(parsePagination({ page: '-5', limit: '0' }), {
      page: 1,
      limit: DEFAULT_PAGE_LIMIT,
      skip: 0,
    });
    assert.deepEqual(parsePagination({ page: { $gt: 0 }, limit: ['50'] }), {
      page: 1,
      limit: DEFAULT_PAGE_LIMIT,
      skip: 0,
    });

    assert.deepEqual(buildPaginationMeta({ page: 2, limit: 10, total: 25 }), {
      page: 2,
      limit: 10,
      total: 25,
      totalPages: 3,
    });
    assert.deepEqual(buildPaginationMeta({ page: 1, limit: 10, total: 0 }), {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    });
  });

  it('AUD-014: Lightweight /api/admin/issues/open-count enforces ADMIN RBAC and executes a single count query', async () => {
    // Unauthenticated -> 401
    assert.equal((await fetch(`${baseUrl}/admin/issues/open-count`)).status, 401);

    // Passenger -> 403
    const passengerToken = signAuthToken({ id: 'p-badge-1', role: ROLES.PASSENGER });
    const passRes = await fetch(`${baseUrl}/admin/issues/open-count`, {
      headers: { Authorization: `Bearer ${passengerToken}` },
    });
    assert.equal(passRes.status, 403);

    // Admin -> 200 with single countDocuments call
    const adminToken = signAuthToken({ id: 'admin-badge-1', role: ROLES.ADMIN });
    const origCount = TransportIssue.countDocuments;
    let countCalls = 0;
    TransportIssue.countDocuments = async (filter) => {
      countCalls += 1;
      assert.deepEqual(filter, { status: { $ne: 'RESOLVED' } });
      return 4;
    };

    try {
      const okRes = await fetch(`${baseUrl}/admin/issues/open-count`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(okRes.status, 200);
      const body = await okRes.json();
      assert.equal(body.data.openIssueReports, 4);
      assert.equal(countCalls, 1);
    } finally {
      TransportIssue.countDocuments = origCount;
    }
  });

  it('AUD-014: Public list endpoints return consistent pagination metadata', async () => {
    const issuesRes = await fetch(`${baseUrl}/issues?page=1&limit=5`);
    assert.equal(issuesRes.status, 200);
    const issuesBody = await issuesRes.json();
    assert.ok(Array.isArray(issuesBody.data));
    assert.ok(issuesBody.pagination);
    assert.equal(typeof issuesBody.pagination.page, 'number');
    assert.equal(typeof issuesBody.pagination.totalPages, 'number');

    const fbRes = await fetch(`${baseUrl}/feedback?page=1&limit=5`);
    assert.equal(fbRes.status, 200);
    const fbBody = await fbRes.json();
    assert.ok(Array.isArray(fbBody.data));
    assert.ok(fbBody.pagination);
  });
});
