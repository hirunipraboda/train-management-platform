import mongoose from 'mongoose';

let listenersRegistered = false;

export const getMongoConnectionOptions = () => ({
  // Fail fast if Atlas primary is unreachable during startup or failover
  serverSelectionTimeoutMS: 5000,
  // Bound initial TCP/TLS handshake
  connectTimeoutMS: 10000,
  // Prevent indefinite hung sockets on stalled queries
  socketTimeoutMS: 45000,
  // Appropriate pool sizing for a single Render web service against MongoDB Atlas
  maxPoolSize: 20,
  minPoolSize: 2,
  retryWrites: true,
});

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️ [MongoDB] Connection disconnected.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('✅ [MongoDB] Connection re-established.');
  });

  mongoose.connection.on('error', (err) => {
    // Never log MONGODB_URI or credentials
    console.error(`❌ [MongoDB] Runtime connection error: ${err.name || 'Error'} - ${err.message}`);
  });
};

export const isDatabaseReady = () => mongoose.connection.readyState === 1;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  const isProd = process.env.NODE_ENV === 'production';

  if (!uri || uri === 'your_mongodb_connection_string') {
    const msg = 'MONGODB_URI is not configured.';
    if (isProd) {
      throw new Error(`FATAL: ${msg}`);
    }
    console.warn(`⚠️ [MongoDB] ${msg}`);
    return false;
  }

  registerConnectionListeners();

  try {
    const conn = await mongoose.connect(uri, getMongoConnectionOptions());
    console.log(`✅ [MongoDB] Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`❌ [MongoDB] Connection error: ${error.message}`);
    if (isProd) {
      throw new Error('FATAL: Unable to connect to MongoDB in production.');
    }
    return false;
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
