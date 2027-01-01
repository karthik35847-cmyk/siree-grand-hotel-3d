import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { connectDatabase, getStorageMode } from './config/db.js';
import { initializeData } from './utils/store.js';
import authRoutes from './routes/auth.js';
import roomRoutes from './routes/rooms.js';
import bookingRoutes from './routes/bookings.js';
import availabilityRoutes from './routes/availability.js';
import enquiryRoutes from './routes/enquiries.js';
import customerRoutes from './routes/customer.js';
import notificationRoutes from './routes/notifications.js';

const app = express();

// Enable when deploying behind a reverse proxy (Cloud Run, Render, Nginx, etc.)
// so express-rate-limit tracks real client IPs accurately.
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());

const allowedOrigins = env.clientOrigin.split(',').map((o) => o.trim()).filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || env.nodeEnv !== 'production') {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.status = 403;
      return callback(err);
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '100kb' }));

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again in a few minutes.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait and try again.' },
});

app.use('/api', generalLimiter);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'siree-grand-hotel-api',
    storage: getStorageMode(),
    emailMode: env.emailMode,
    provisionalListing: true,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/customer/auth', authLimiter);
app.use('/api/customer', customerRoutes);
app.use('/api/rooms', roomRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/availability-blocks', availabilityRoutes);
app.use('/api/enquiries', enquiryRoutes);
app.use('/api/notifications', notificationRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// Centralized safe error handler (never leaks stack traces in production)
app.use((err, _req, res, _next) => {
  console.error('[server error]', err?.message || 'Unknown error');
  res.status(err?.status || 500).json({
    error: env.nodeEnv === 'production' ? 'Something went wrong. Please try again.' : err?.message || 'Server error.',
  });
});

async function start() {
  await connectDatabase();
  await initializeData();
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[server] Siree Grand Hotel API listening on http://localhost:${env.port} (storage: ${getStorageMode()})`);
  });
}

start();
