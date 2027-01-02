import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDistPath = path.resolve(__dirname, '../../client/dist');

const app = express();

// Enable when deploying behind a reverse proxy (Cloud Run, Render, Nginx, etc.)
// so express-rate-limit tracks real client IPs accurately.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
        connectSrc: ["'self'"],
        frameSrc: ["'self'", 'https://www.google.com', 'https://maps.google.com'],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
  })
);

const allowedOrigins = env.clientOrigin
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

function isSameOriginRequest(req, normalizedOrigin) {
  try {
    const parsed = new URL(normalizedOrigin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const rawHost = req.get('x-forwarded-host') || req.get('host') || '';
    const requestHost = rawHost.split(',')[0].trim().toLowerCase();
    const rawProto = req.get('x-forwarded-proto') || req.protocol || 'http';
    const requestProto = rawProto.split(',')[0].trim().toLowerCase();
    return (
      Boolean(requestHost) &&
      parsed.host.toLowerCase() === requestHost &&
      parsed.protocol === `${requestProto}:`
    );
  } catch {
    return false;
  }
}

const apiCorsOptions = (req, callback) => {
  const origin = req.get('origin');
  const normalizedOrigin = origin ? origin.trim().replace(/\/+$/, '') : '';
  const options = {
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  if (
    !normalizedOrigin ||
    env.nodeEnv !== 'production' ||
    allowedOrigins.includes(normalizedOrigin) ||
    isSameOriginRequest(req, normalizedOrigin)
  ) {
    return callback(null, { ...options, origin: true });
  }

  const err = new Error('Origin not allowed by CORS');
  err.status = 403;
  return callback(err);
};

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

app.use('/api', cors(apiCorsOptions), generalLimiter);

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

// Serve built React SPA when running in production / SERVE_CLIENT=true
const shouldServeClient =
  (env.nodeEnv === 'production' || process.env.SERVE_CLIENT === 'true') &&
  fs.existsSync(clientDistPath);

if (shouldServeClient) {
  app.use(
    '/assets',
    express.static(path.join(clientDistPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
    })
  );
  app.use(
    express.static(clientDistPath, {
      maxAge: '1h',
      index: false,
    })
  );
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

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
  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(
      `[server] Siree Grand Hotel API listening on http://localhost:${env.port} (storage: ${getStorageMode()}, email: ${env.emailMode}, spa: ${shouldServeClient ? 'enabled' : 'disabled'})`
    );
  });

  const shutdown = (signal) => {
    console.log(`[server] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close().catch(() => {});
      }
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 8000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start();
