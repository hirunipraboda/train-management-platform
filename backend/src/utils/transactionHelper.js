import mongoose from 'mongoose';

let warnedStandaloneFallback = false;

/**
 * Execute a callback inside a MongoDB transaction when running on a replica set / mongos.
 * - Production: NEVER falls back silently to non-transactional execution (throws 503).
 * - Development/Test: logs a clear warning and falls back only when standalone MongoDB is detected.
 */
export const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (err) {
    const msg = err?.message || '';
    const isUnsupportedStandalone =
      err?.code === 20 ||
      err?.codeName === 'IllegalOperation' ||
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      msg.includes('Transactions are not supported') ||
      msg.includes('does not support retryable writes');

    if (isUnsupportedStandalone) {
      if (process.env.NODE_ENV === 'production') {
        const txErr = new Error(
          'Database transactions are required in production but are not supported by the connected MongoDB deployment.'
        );
        txErr.statusCode = 503;
        throw txErr;
      }

      if (!warnedStandaloneFallback) {
        warnedStandaloneFallback = true;
        console.warn(
          '⚠️ [Transaction] Standalone MongoDB detected in non-production mode; falling back to non-transactional execution.'
        );
      }
      return await work(null);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};
