import express from 'express';
import { z } from 'zod';
import {
  listRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
} from '../utils/store.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const roomInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens.')
    .min(2)
    .max(80)
    .optional(),
  name: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(60),
  shortDescription: z.string().trim().min(8).max(260),
  description: z.string().trim().min(10).max(1200),
  maxGuests: z.coerce.number().int().min(1).max(12),
  totalUnits: z.coerce.number().int().min(1).max(50),
  pricePerNight: z.union([z.null(), z.coerce.number().min(0).max(500000)]).optional(),
  currency: z.string().trim().max(8).optional(),
  bedLabel: z.string().trim().max(80).optional(),
  areaLabel: z.string().trim().max(80).optional(),
  imageUrl: z.string().trim().max(300).optional(),
  gallery: z.array(z.string().trim().max(300)).max(10).optional(),
  details: z.array(z.string().trim().max(160)).max(12).optional(),
  isProvisional: z.boolean().optional(),
  active: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional(),
});

// Public: list active rooms
router.get('/', async (_req, res, next) => {
  try {
    const rooms = await listRooms({ includeInactive: false });
    res.json({ rooms });
  } catch (err) {
    next(err);
  }
});

// Admin: list all rooms including inactive
router.get('/all', requireAdmin, async (_req, res, next) => {
  try {
    const rooms = await listRooms({ includeInactive: true });
    res.json({ rooms });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const room = await getRoomById(req.params.id);
    if (!room) return res.status(404).json({ error: 'Room not found.' });
    return res.json({ room });
  } catch (err) {
    return next(err);
  }
});

// Admin: create room
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const parsed = roomInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid room details.' });
    }
    const slug =
      parsed.data.slug ||
      parsed.data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') +
        '-' +
        Date.now().toString().slice(-4);

    const room = await createRoom({
      ...parsed.data,
      slug,
      pricePerNight: parsed.data.pricePerNight ?? null,
      currency: parsed.data.currency || 'INR',
      bedLabel: parsed.data.bedLabel || 'Configuration pending confirmation',
      areaLabel: parsed.data.areaLabel || 'Size pending confirmation',
      imageUrl: parsed.data.imageUrl || '/images/grand-suite.jpg',
      gallery: parsed.data.gallery?.length ? parsed.data.gallery : ['/images/grand-suite.jpg'],
      details: parsed.data.details?.length ? parsed.data.details : ['Details pending owner confirmation'],
      isProvisional: parsed.data.isProvisional ?? true,
      active: parsed.data.active ?? true,
      sortOrder: parsed.data.sortOrder ?? 10,
    });
    return res.status(201).json({ room });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'A room with that slug already exists.' });
    }
    return next(err);
  }
});

// Admin: update room
router.patch('/:id', requireAdmin, async (req, res, next) => {
  try {
    const partialSchema = roomInputSchema.partial();
    const parsed = partialSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid room update.' });
    }
    const updated = await updateRoom(req.params.id, parsed.data);
    if (!updated) return res.status(404).json({ error: 'Room not found.' });
    return res.json({ room: updated });
  } catch (err) {
    return next(err);
  }
});

// Admin: delete room
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const deleted = await deleteRoom(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Room not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
