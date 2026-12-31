import mongoose from 'mongoose';
import { env } from './env.js';

let storageMode = 'memory';

export async function connectDatabase() {
  if (!env.mongoUri) {
    console.log('[db] MONGODB_URI not configured — running with temporary in-memory store.');
    storageMode = 'memory';
    return storageMode;
  }

  try {
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 6000,
      dbName: 'siree_grand_hotel_3d',
    });
    storageMode = 'mongodb';
    console.log('[db] Connected to MongoDB database (siree_grand_hotel_3d).');
  } catch (err) {
    // Log only high-level message without ever leaking connection string or credentials
    console.warn('[db] MongoDB connection unavailable; falling back to in-memory store:', err?.name || 'ConnectionError');
    storageMode = 'memory';
  }

  return storageMode;
}

export function getStorageMode() {
  return storageMode;
}
