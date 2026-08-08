// lib/mongo-simple.ts
import mongoose from 'mongoose';

let isConnected = false;

function isMongooseConnected() {
  return mongoose.connection.readyState === 1;
}

if (!mongoose.connection.listenerCount('disconnected')) {
  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.log('⚠ MongoDB disconnected');
  });
}

export async function connectDB() {
  if (isConnected && isMongooseConnected()) {
    return;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined');
  }

  console.log('📡 Connecting to MongoDB...');

  try {
  const useTls = process.env.MONGODB_TLS !== 'false';
  const tlsAllowInvalidCertificates = process.env.MONGODB_TLS_ALLOW_INVALID_CERTS === 'true';

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    connectTimeoutMS: 10000,
    family: 4,
    ...(useTls ? { tls: true } : {}),
    ...(tlsAllowInvalidCertificates ? { tlsAllowInvalidCertificates: true } : {}),
  });

    isConnected = isMongooseConnected();
    console.log('✅ MongoDB connected!');
  } catch (error: any) {
    isConnected = false;
    console.error('❌ Connection failed:', error.message);
    throw error;
  }
}

// Export mongoose for models
export { mongoose };