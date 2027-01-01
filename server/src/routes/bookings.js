import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import {
  checkRoomAvailability,
  computePricingSnapshot,
  createBookingRecord,
  findBookingByClientRequestId,
  findBookingByReferenceAndEmail,
  listBookings,
  listRooms,
  logAdminAction,
  queueBookingNotification,
  updateBookingStatus,
} from '../utils/store.js';
import { getTodayIst, nightsBetween, parseIsoDateOnly } from '../utils/dates.js';
import { optionalCustomer, requireAdmin } from '../middleware/auth.js';
import { BOOKING_STATUSES } from '../utils/validators.js';

const router = express.Router();

// Simple per-room lock queue so two simultaneous booking requests cannot race past overlap checks
const roomLocks = new Map();
async function withRoomLock(roomId, fn) {
  const prev = roomLocks.get(roomId) || Promise.resolve();
  let release;
  const next = new Promise((resolve) => {
    release = resolve;
  });
  roomLocks.set(roomId, prev.then(() => next));
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (roomLocks.get(roomId) === next) {
      roomLocks.delete(roomId);
    }
  }
}

const bookingRequestSchema = z.object({
  roomId: z.string().trim().min(1),
  checkIn: z.string().trim(),
  checkOut: z.string().trim(),
  guests: z.coerce.number().int().min(1).max(12),
  customerName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  customerEmail: z.string().trim().email('Please enter a valid email address.').max(160),
  customerPhone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(40)
    .regex(/^[+0-9()\-\s]+$/, 'Phone number contains invalid characters.'),
  specialRequests: z.string().trim().max(800).optional(),
  clientRequestId: z.string().trim().min(8).max(80).optional(),
});

const lookupSchema = z.object({
  reference: z.string().trim().min(4).max(40),
  email: z.string().trim().email('Please enter the email used for booking.').max(160),
});

// Public: check live availability + server-computed price quote for a date range
router.get('/availability', async (req, res, next) => {
  try {
    const checkIn = parseIsoDateOnly(String(req.query.checkIn || ''));
    const checkOut = parseIsoDateOnly(String(req.query.checkOut || ''));
    const guests = Math.max(1, Number(req.query.guests) || 1);
    const roomId = req.query.roomId ? String(req.query.roomId) : null;

    if (!checkIn || !checkOut) {
      return res.status(400).json({ error: 'Please provide valid check-in and check-out dates (YYYY-MM-DD).' });
    }
    if (checkIn < getTodayIst()) {
      return res.status(400).json({ error: 'Check-in date cannot be in the past (IST).' });
    }
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1 || nights > 30) {
      return res.status(400).json({ error: 'Stay must be between 1 and 30 nights.' });
    }

    const buildEntry = (room, check) => {
      const fitsGuests = guests <= room.maxGuests;
      const pricing = computePricingSnapshot(room, nights);
      return {
        roomId: room.id,
        roomName: room.name,
        available: check.available && fitsGuests,
        remainingUnits: check.remainingUnits,
        maxGuests: room.maxGuests,
        availabilityStatus: room.availabilityStatus || 'available',
        pricing,
        reason: !fitsGuests
          ? `Maximum capacity for this sample category is ${room.maxGuests} guests.`
          : check.reason,
      };
    };

    if (roomId) {
      const check = await checkRoomAvailability(roomId, checkIn, checkOut);
      if (!check.room) return res.status(404).json({ error: 'Room not found.' });
      return res.json({
        checkIn: req.query.checkIn,
        checkOut: req.query.checkOut,
        nights,
        guests,
        results: [buildEntry(check.room, check)],
      });
    }

    const rooms = await listRooms({ includeInactive: false });
    const results = await Promise.all(
      rooms.map(async (room) => {
        const check = await checkRoomAvailability(room.id, checkIn, checkOut);
        return buildEntry(room, check);
      })
    );

    return res.json({
      checkIn: req.query.checkIn,
      checkOut: req.query.checkOut,
      nights,
      guests,
      results,
    });
  } catch (err) {
    return next(err);
  }
});

// Public (privacy-safe): guest lookup requires BOTH reference AND matching email
router.post('/lookup', async (req, res, next) => {
  try {
    const parsed = lookupSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Provide booking reference and email.' });
    }
    const booking = await findBookingByReferenceAndEmail(parsed.data.reference, parsed.data.email);
    if (!booking) {
      return res.status(404).json({ error: 'No booking found matching that reference and email.' });
    }
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
});

// Public (optional customer JWT): create provisional booking request with server-side pricing & overlap guard
router.post('/', optionalCustomer, async (req, res, next) => {
  try {
    const parsed = bookingRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking details.' });
    }

    // Prevent accidental double-click duplicates if client sends clientRequestId
    if (parsed.data.clientRequestId) {
      const existingReq = await findBookingByClientRequestId(parsed.data.clientRequestId);
      if (existingReq) {
        return res.status(200).json({ booking: existingReq, deduplicated: true });
      }
    }

    const checkIn = parseIsoDateOnly(parsed.data.checkIn);
    const checkOut = parseIsoDateOnly(parsed.data.checkOut);
    if (!checkIn || !checkOut) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }
    if (checkIn < getTodayIst()) {
      return res.status(400).json({ error: 'Check-in date cannot be in the past (IST).' });
    }

    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1 || nights > 30) {
      return res.status(400).json({ error: 'Check-out must be at least 1 night after check-in (max 30 nights).' });
    }

    const outcome = await withRoomLock(parsed.data.roomId, async () => {
      const check = await checkRoomAvailability(parsed.data.roomId, checkIn, checkOut);
      if (!check.room) {
        return { statusCode: 404, error: 'Selected room was not found.' };
      }
      if (parsed.data.guests > check.room.maxGuests) {
        return {
          statusCode: 400,
          error: `Selected room supports up to ${check.room.maxGuests} guest(s).`,
        };
      }
      if (!check.available) {
        return {
          statusCode: 409,
          error: check.reason || 'Room is unavailable for the selected dates. Please choose different dates.',
        };
      }

      // Compute pricing strictly on the server (never trust any client amount)
      const pricing = computePricingSnapshot(check.room, nights);

      const refCode = `SGH-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const booking = await createBookingRecord({
        reference: refCode,
        clientRequestId: parsed.data.clientRequestId || null,
        roomId: check.room.id,
        roomName: check.room.name,
        customerId: req.customer ? req.customer.sub : null,
        checkIn,
        checkOut,
        nights,
        guests: parsed.data.guests,
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail,
        customerPhone: parsed.data.customerPhone,
        specialRequests: parsed.data.specialRequests || '',
        ...pricing,
        status: 'pending',
        isProvisionalRequest: true,
      });

      const notification = await queueBookingNotification('booking_created', booking);
      return { statusCode: 201, booking, notification };
    });

    if (outcome.error) {
      return res.status(outcome.statusCode).json({ error: outcome.error });
    }
    return res.status(201).json({
      booking: outcome.booking,
      notificationMode: outcome.notification?.mode || 'test',
    });
  } catch (err) {
    return next(err);
  }
});

// Admin: list all bookings
router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const bookings = await listBookings();
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

// Admin: update booking status (pending | confirmed | rejected | cancelled) with optional note
router.patch('/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const statusSchema = z.object({
      status: z.enum(BOOKING_STATUSES),
      note: z.string().trim().max(400).optional(),
    });
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }
    const result = await updateBookingStatus(req.params.id, parsed.data.status, {
      note: parsed.data.note || '',
      actor: 'admin',
      cancelledBy: parsed.data.status === 'cancelled' ? 'admin' : null,
    });
    if (result.error) {
      return res.status(result.statusCode || 400).json({ error: result.error });
    }

    const eventType =
      parsed.data.status === 'cancelled' ? 'booking_cancelled' : 'booking_status_changed';
    await queueBookingNotification(eventType, result.booking, {
      note: parsed.data.note || '',
      actor: 'property admin',
    });

    await logAdminAction({
      admin: req.admin,
      action: `booking.${parsed.data.status}`,
      entityType: 'booking',
      entityId: result.booking.id,
      summary: `Set ${result.booking.reference} to ${parsed.data.status}`,
    });

    return res.json({ booking: result.booking });
  } catch (err) {
    return next(err);
  }
});

export default router;
