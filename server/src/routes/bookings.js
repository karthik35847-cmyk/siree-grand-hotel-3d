import crypto from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import {
  checkRoomAvailability,
  createBookingRecord,
  listBookings,
  listRooms,
  updateBookingStatus,
} from '../utils/store.js';
import { getTodayUtc, nightsBetween, parseIsoDateOnly } from '../utils/dates.js';
import { requireAdmin } from '../middleware/auth.js';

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
});

// Public: check live availability for a date range across one or all rooms
router.get('/availability', async (req, res, next) => {
  try {
    const checkIn = parseIsoDateOnly(String(req.query.checkIn || ''));
    const checkOut = parseIsoDateOnly(String(req.query.checkOut || ''));
    const guests = Math.max(1, Number(req.query.guests) || 1);
    const roomId = req.query.roomId ? String(req.query.roomId) : null;

    if (!checkIn || !checkOut) {
      return res.status(400).json({ error: 'Please provide valid check-in and check-out dates (YYYY-MM-DD).' });
    }
    if (checkIn < getTodayUtc()) {
      return res.status(400).json({ error: 'Check-in date cannot be in the past.' });
    }
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1 || nights > 30) {
      return res.status(400).json({ error: 'Stay must be between 1 and 30 nights.' });
    }

    if (roomId) {
      const check = await checkRoomAvailability(roomId, checkIn, checkOut);
      if (!check.room) return res.status(404).json({ error: 'Room not found.' });
      const fitsGuests = guests <= check.room.maxGuests;
      return res.json({
        checkIn: req.query.checkIn,
        checkOut: req.query.checkOut,
        nights,
        guests,
        results: [
          {
            roomId: check.room.id,
            roomName: check.room.name,
            available: check.available && fitsGuests,
            remainingUnits: check.remainingUnits,
            maxGuests: check.room.maxGuests,
            reason: !fitsGuests
              ? `Maximum capacity for this sample category is ${check.room.maxGuests} guests.`
              : check.reason,
          },
        ],
      });
    }

    const rooms = await listRooms({ includeInactive: false });
    const results = await Promise.all(
      rooms.map(async (room) => {
        const check = await checkRoomAvailability(room.id, checkIn, checkOut);
        const fitsGuests = guests <= room.maxGuests;
        return {
          roomId: room.id,
          roomName: room.name,
          available: check.available && fitsGuests,
          remainingUnits: check.remainingUnits,
          maxGuests: room.maxGuests,
          reason: !fitsGuests
            ? `Maximum capacity for this sample category is ${room.maxGuests} guests.`
            : check.reason,
        };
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

// Public: create provisional booking request with atomic overlap protection
router.post('/', async (req, res, next) => {
  try {
    const parsed = bookingRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking details.' });
    }

    const checkIn = parseIsoDateOnly(parsed.data.checkIn);
    const checkOut = parseIsoDateOnly(parsed.data.checkOut);
    if (!checkIn || !checkOut) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }
    if (checkIn < getTodayUtc()) {
      return res.status(400).json({ error: 'Check-in date cannot be in the past.' });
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

      const refCode = `SGH-${new Date().getUTCFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const booking = await createBookingRecord({
        reference: refCode,
        roomId: check.room.id,
        roomName: check.room.name,
        checkIn,
        checkOut,
        nights,
        guests: parsed.data.guests,
        customerName: parsed.data.customerName,
        customerEmail: parsed.data.customerEmail,
        customerPhone: parsed.data.customerPhone,
        specialRequests: parsed.data.specialRequests || '',
        status: 'pending',
        isProvisionalRequest: true,
      });

      return { statusCode: 201, booking };
    });

    if (outcome.error) {
      return res.status(outcome.statusCode).json({ error: outcome.error });
    }
    return res.status(201).json({ booking: outcome.booking });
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

// Admin: update booking status
router.patch('/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const statusSchema = z.object({ status: z.enum(['pending', 'confirmed', 'cancelled']) });
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid booking status.' });
    }
    const result = await updateBookingStatus(req.params.id, parsed.data.status);
    if (result.error) {
      return res.status(result.statusCode || 400).json({ error: result.error });
    }
    return res.json({ booking: result.booking });
  } catch (err) {
    return next(err);
  }
});

export default router;
