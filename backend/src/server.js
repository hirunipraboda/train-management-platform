import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB, disconnectDB, isDatabaseReady } from './config/db.js';
import { validateSecuritySecrets } from './config/secrets.js';
import { createCorsOptions } from './config/corsConfig.js';
import { ensureInitialAdmin } from './seed/initAdmin.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { securityHeaders } from './middleware/securityHeaders.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Hardening: hide Express signature & trust exactly 1 reverse proxy hop (Render)
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Request correlation ID & HTTP Security Headers
app.use(requestIdMiddleware);
app.use(securityHeaders);

// Strict CORS configuration (environment-aware, no open fallback)
app.use(cors(createCorsOptions()));

// Explicit Request Body Size & Parameter Limits
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb', parameterLimit: 100 }));

// Liveness endpoint (indicates Express process is running)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'alive',
    message: 'TrainTrack Sri Lanka API is running',
  });
});

// Readiness endpoint (reflects actual MongoDB connectivity without leaking connection details)
app.get('/api/health/ready', (req, res) => {
  if (!isDatabaseReady()) {
    return res.status(503).json({
      success: false,
      status: 'not_ready',
      database: 'disconnected',
    });
  }
  return res.status(200).json({
    success: true,
    status: 'ready',
    database: 'connected',
  });
});

// Mount modular API routes
app.use('/api', apiRouter);

// 404 handler
app.use(notFoundHandler);

// Centralized error handler
app.use(errorHandler);

export const shutdownGracefully = async (server, signal = 'SIGTERM') => {
  console.log(`🛑 [Server] Received ${signal}. Closing HTTP server and MongoDB connection...`);
  if (server && typeof server.close === 'function') {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
};

// Connect to MongoDB and start server (fail-fast in production if secrets or DB are unavailable)
const startServer = async () => {
  validateSecuritySecrets();
  const connected = await connectDB();

  if (!connected && process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: Refusing to start in production without MongoDB connection.');
  }

  if (connected) {
    await ensureInitialAdmin();
  }

  const server = app.listen(PORT, () => {
    console.log(`🚀 [Server] TrainTrack Sri Lanka API running on port ${PORT}`);
    console.log(`🔗 [Health] http://localhost:${PORT}/api/health`);
    console.log(`🔗 [Ready]  http://localhost:${PORT}/api/health/ready`);
  });

  for (const sig of ['SIGTERM', 'SIGINT']) {
    process.once(sig, async () => {
      try {
        await shutdownGracefully(server, sig);
        process.exit(0);
      } catch (err) {
        console.error('Error during graceful shutdown:', err.message);
        process.exit(1);
      }
    });
  }

  return server;
};

// Export app for testing and run when invoked directly
export { app, startServer };

if (process.env.NODE_ENV !== 'test') {
  startServer().catch((err) => {
    console.error(`❌ [Startup] ${err.message}`);
    process.exit(1);
  });
}
