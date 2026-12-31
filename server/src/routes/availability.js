import express from 'express';
import { z } from 'zod';
import {
  createBlockedDateRecord,
  deleteBlockedDate,
  getRoomById,
  listBlockedDates,
} from '../utils/store.js';
import { nightsBetween, parseIsoDateOnly } from '../utils/dates.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const blockSchema = z.object({
  roomId: z.string().trim().min(1),
  startDate: z.string().trim(),
  endDate: z.string().trim(),
  reason: z.string().trim().min(2).max(200).optional(),
});

// Admin: list blocked date ranges
router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const blocks = await listBlockedDates();
    res.json({ blocks });
  } catch (err) {
    next(err);
  }
});

// Admin: create blocked date range
router.post('/', requireAdmin, async (req, res, next) => {
  try {
    const parsed = blockSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid date block.' });
    }

    const startDate = parseIsoDateOnly(parsed.data.startDate);
    const endDate = parseIsoDateOnly(parsed.data.endDate);
    if (!startDate || !endDate || nightsBetween(startDate, endDate) < 1) {
      return res.status(400).json({ error: 'End date must be after start date.' });
    }

    const room = await getRoomById(parsed.data.roomId);
    if (!room) return res.status(404).json({ error: 'Room not found.' });

    const block = await createBlockedDateRecord({
      roomId: room.id,
      roomName: room.name,
      startDate,
      endDate,
      reason: parsed.data.reason || 'Unavailable (managed by admin)',
    });
    return res.status(201).json({ block });
  } catch (err) {
    return next(err);
  }
});

// Admin: remove blocked date range
router.delete('/:id', requireAdmin, async (req, res, next) => {
  try {
    const deleted = await deleteBlockedDate(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Blocked date range not found.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
