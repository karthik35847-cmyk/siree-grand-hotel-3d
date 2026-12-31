import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

// Never use a weak hardcoded JWT secret. If omitted in local dev, generate a strong ephemeral key.
const ephemeralSecret = crypto.randomBytes(48).toString('hex');
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  console.warn('[security] JWT_SECRET is not set in production. Using an ephemeral runtime secret.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || ephemeralSecret,
  adminSeedEmail: (process.env.ADMIN_SEED_EMAIL || '').trim().toLowerCase(),
  adminSeedPassword: process.env.ADMIN_SEED_PASSWORD || '',
};
