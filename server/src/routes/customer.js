import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  createCustomer,
  findCustomerByEmail,
  findCustomerById,
  getBookingById,
  listBookingsForCustomer,
  queueBookingNotification,
  updateBookingStatus,
  updateCustomerProfile,
} from '../utils/store.js';
import { requireCustomer, signCustomerToken } from '../middleware/auth.js';
import { getTodayIst, parseIsoDateOnly } from '../utils/dates.js';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[+0-9()\-\s]*$/, 'Phone number contains invalid characters.')
    .optional(),
  password: z.string().min(8, 'Password must be at least 8 characters long.').max(120),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(120),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[+0-9()\-\s]*$/, 'Phone number contains invalid characters.')
    .optional(),
});

const cancelSchema = z.object({
  reason: z.string().trim().max(400).optional(),
});

// Helper: verify booking belongs strictly to this authenticated customer
function ownsBooking(booking, customer) {
  if (!booking || !customer) return false;
  if (booking.customerId && String(booking.customerId) === String(customer.sub)) {
    return true;
  }
  return booking.customerEmail.toLowerCase() === String(customer.email || '').toLowerCase();
}

router.post('/auth/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration fields.' });
    }

    const existing = await findCustomerByEmail(parsed.data.email);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const customer = await createCustomer({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || '',
      passwordHash,
    });
    const token = signCustomerToken(customer);
    return res.status(201).json({ token, customer });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    return next(err);
  }
});

router.post('/auth/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid email and password.' });
    }

    const customer = await findCustomerByEmail(parsed.data.email);
    if (!customer) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const ok = await bcrypt.compare(parsed.data.password, customer.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const safeCustomer = {
      id: String(customer._id || customer.id),
      name: customer.name,
      email: customer.email,
      phone: customer.phone || '',
      role: 'customer',
    };
    const token = signCustomerToken(safeCustomer);
    return res.json({ token, customer: safeCustomer });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireCustomer, async (req, res, next) => {
  try {
    const profile = await findCustomerById(req.customer.sub);
    if (!profile) return res.status(404).json({ error: 'Account not found.' });
    return res.json({ customer: profile });
  } catch (err) {
    return next(err);
  }
});

router.patch('/profile', requireCustomer, async (req, res, next) => {
  try {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
    }
    const patch = {};
    if (parsed.data.name !== undefined) patch.name = parsed.data.name;
    if (parsed.data.phone !== undefined) patch.phone = parsed.data.phone;
    const updated = await updateCustomerProfile(req.customer.sub, patch);
    if (!updated) return res.status(404).json({ error: 'Account not found.' });
    return res.json({ customer: updated });
  } catch (err) {
    return next(err);
  }
});

router.get('/bookings', requireCustomer, async (req, res, next) => {
  try {
    const bookings = await listBookingsForCustomer(req.customer.sub, req.customer.email);
    return res.json({ bookings });
  } catch (err) {
    return next(err);
  }
});

router.get('/bookings/:id', requireCustomer, async (req, res, next) => {
  try {
    const booking = await getBookingById(req.params.id);
    if (!booking || !ownsBooking(booking, req.customer)) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    return res.json({ booking });
  } catch (err) {
    return next(err);
  }
});

router.post('/bookings/:id/cancel', requireCustomer, async (req, res, next) => {
  try {
    const parsed = cancelSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid cancellation reason.' });
    }

    const booking = await getBookingById(req.params.id);
    if (!booking || !ownsBooking(booking, req.customer)) {
      return res.status(404).json({ error: 'Booking not found.' });
    }

    if (booking.status === 'cancelled' || booking.status === 'rejected') {
      return res.status(409).json({ error: `This reservation is already ${booking.status}.` });
    }

    const checkInDate = parseIsoDateOnly(booking.checkIn);
    if (!checkInDate || checkInDate <= getTodayIst()) {
      return res.status(409).json({
        error: 'Only future reservations (check-in after today IST) can be cancelled online. Please contact the hotel directly.',
      });
    }

    const result = await updateBookingStatus(booking.id, 'cancelled', {
      note: parsed.data.reason || 'Cancelled by guest',
      actor: 'customer',
      cancelledBy: 'customer',
    });
    if (result.error) {
      return res.status(result.statusCode || 400).json({ error: result.error });
    }

    await queueBookingNotification('booking_cancelled', result.booking, {
      note: parsed.data.reason || 'Cancelled by guest',
      actor: 'the guest',
    });

    return res.json({ booking: result.booking });
  } catch (err) {
    return next(err);
  }
});

export default router;
