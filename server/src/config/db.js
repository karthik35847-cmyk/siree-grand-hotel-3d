import mongoose from 'mongoose';
import { env } from './env.js';

let storageMode = 'memory';

export async function connectDatabase() {
  if (!env.mongoUri) {
    console.log('[db] MONGODB_URI not configured — running with temporary in-memory store.');
    storageMode = 'memory';
    return storageMode;
  }

  const trimmed = env.mongoUri.trim();
  if (!trimmed.startsWith('mongodb://') && !trimmed.startsWith('mongodb+srv://')) {
    console.warn('[db] MONGODB_URI does not start with mongodb:// or mongodb+srv://; falling back to in-memory store.');
    storageMode = 'memory';
    return storageMode;
  }

  try {
    await mongoose.connect(trimmed, {
      serverSelectionTimeoutMS: 6000,
      dbName: 'siree_grand_hotel_3d',
    });
    storageMode = 'mongodb';
    console.log('[db] Connected to MongoDB database (siree_grand_hotel_3d).');
  } catch (err) {
    const errName = err?.name || 'ConnectionError';
    if (errName === 'MongoParseError') {
      console.warn(
        '[db] MongoDB URI could not be parsed (MongoParseError). Check that special characters in the password (such as @, :, /, #) are URL-encoded. Falling back to temporary in-memory store.'
      );
    } else {
      console.warn(`[db] MongoDB connection unavailable (${errName}); falling back to temporary in-memory store.`);
    }
    storageMode = 'memory';
  }

  return storageMode;
}

export function getStorageMode() {
  return storageMode;
}
