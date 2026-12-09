import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import {
  getPaymentMode,
  getPublicPaymentConfig,
  getPaymentGatewayConfig,
} from '../src/config/paymentConfig.js';
import {
  paymentService,
  verifyWebhookSignature,
  verifyTicketQr,
} from '../src/services/paymentService.js';

describe('Phase 8 Verification – Production Payment Restrictions (AUD-004)', () => {
  const withEnv = async (overrides, fn) => {
    const saved = {};
    for (const key of Object.keys(overrides)) {
      saved[key] = process.env[key];
      if (overrides[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = overrides[key];
      }
    }
    try {
      return await fn();
    } finally {
      for (const key of Object.keys(overrides)) {
        if (saved[key] === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = saved[key];
        }
      }
    }
  };

  it('defaults PAYMENT_MODE safely to production when NODE_ENV=production and rejects invalid modes', async () => {
    await withEnv({ NODE_ENV: 'production', PAYMENT_MODE: undefined }, async () => {
      assert.equal(getPaymentMode(), 'production');
      const pub = getPublicPaymentConfig();
      assert.equal(pub.mode, 'production');
      assert.equal(pub.demoEnabled, false);
      assert.equal(pub.gatewayConfigured, false);
      assert.match(pub.notice, /unavailable/i);
    });

    await withEnv({ NODE_ENV: 'production', PAYMENT_MODE: 'fake_sandbox' }, async () => {
      assert.throws(() => getPaymentMode(), /Invalid PAYMENT_MODE/i);
    });
  });

  it('rejects simulated card payments in production both without gateway (503) and with gateway (400)', async () => {
    const originalReadyState = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

    try {
      await withEnv(
        {
          NODE_ENV: 'production',
          PAYMENT_MODE: 'production',
          PAYMENT_GATEWAY_PROVIDER: undefined,
          PAYMENT_GATEWAY_WEBHOOK_SECRET: undefined,
        },
        async () => {
          await assert.rejects(
            () =>
              paymentService.processPayment({
                bookingId: '507f1f77bcf86cd799439011',
                demoCardNumber: '4242 4242 4242 4242',
                cardholderName: 'Test Passenger',
              }),
            (err) => err.statusCode === 503 && /unavailable in production mode/i.test(err.message)
          );
        }
      );

      await withEnv(
        {
          NODE_ENV: 'production',
          PAYMENT_MODE: 'production',
          PAYMENT_GATEWAY_PROVIDER: 'PAYHERE',
          PAYMENT_GATEWAY_WEBHOOK_SECRET: 'test-webhook-secret-at-least-32-chars!!',
        },
        async () => {
          assert.equal(getPaymentGatewayConfig().isConfigured, true);
          await assert.rejects(
            () =>
              paymentService.processPayment({
                bookingId: '507f1f77bcf86cd799439011',
                demoCardNumber: '4242 4242 4242 4242',
                cardholderName: 'Test Passenger',
              }),
            (err) => err.statusCode === 400 && /disabled in production mode/i.test(err.message)
          );
        }
      );
    } finally {
      if (originalReadyState) {
        Object.defineProperty(mongoose.connection, 'readyState', originalReadyState);
      } else {
        delete mongoose.connection.readyState;
      }
    }
  });

  it('enforces HMAC-SHA256 webhook signature verification and rejects missing/tampered signatures', () => {
    const secret = 'test-webhook-secret-key-32-bytes-long!!';
    const payload = {
      eventId: 'evt-1001',
      bookingReference: 'TT-2026-100001',
      transactionReference: 'GW-TXN-999',
      amount: 1500,
      currency: 'LKR',
      status: 'PAID',
    };

    const validSig = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    assert.equal(verifyWebhookSignature(payload, validSig, secret), true);
    assert.equal(verifyWebhookSignature(payload, `sha256=${validSig}`, secret), true);
    assert.equal(verifyWebhookSignature(payload, 'invalid-signature', secret), false);
    assert.equal(verifyWebhookSignature({ ...payload, amount: 1 }, validSig, secret), false);
    assert.equal(verifyWebhookSignature(payload, '', secret), false);
    assert.equal(verifyWebhookSignature(payload, validSig, ''), false);
  });

  it('explicitly labels demo mode configuration and verifies QR tamper protection', async () => {
    await withEnv(
      {
        NODE_ENV: 'test',
        PAYMENT_MODE: 'demo',
        TICKET_QR_SECRET: 'test-qr-secret-32-bytes-minimum-length!!',
      },
      async () => {
        const pub = getPublicPaymentConfig();
        assert.equal(pub.mode, 'demo');
        assert.equal(pub.demoEnabled, true);
        assert.equal(pub.gatewayProvider, 'DEMO_SANDBOX');
        assert.match(pub.notice, /Demo Payment/i);

        const sig = crypto
          .createHmac('sha256', process.env.TICKET_QR_SECRET)
          .update('TKT-2026-123456:TT-2026-123456:trip-1')
          .digest('hex')
          .slice(0, 16);

        const validQr = JSON.stringify({
          ticketNumber: 'TKT-2026-123456',
          bookingReference: 'TT-2026-123456',
          tripId: 'trip-1',
          isDemo: true,
          sig,
        });

        assert.equal(verifyTicketQr(validQr), true);
        assert.equal(
          verifyTicketQr(
            JSON.stringify({
              ticketNumber: 'TKT-2026-999999',
              bookingReference: 'TT-2026-123456',
              tripId: 'trip-1',
              isDemo: true,
              sig,
            })
          ),
          false
        );
      }
    );
  });
});
