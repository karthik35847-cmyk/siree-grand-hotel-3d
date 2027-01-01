import express from 'express';
import { z } from 'zod';
import {
  createBlockedDateRecord,
  deleteBlockedDate,
  findConflictingBookingsForBlock,
  getRoomById,
  listBlockedDates,
  logAdminAction,
} from '../utils/store.js';
import { getTodayIst, nightsBetween, parseIsoDateOnly } from '../utils/dates.js';
import { requireAdmin, requireRole } from '../middleware/auth.js';

const router = express.Router();

const blockSchema = z.object({
  roomId: z.string().trim().min(1),
  startDate: z.string().trim(),
  endDate: z.string().trim(),
  blockedUnits: z.union([z.null(), z.coerce.number().int().min(1).max(50)]).optional(),
  reason: z.string().trim().min(2).max(200).optional(),
  allowConflictOverride: z.boolean().optional(),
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

// Admin: create blocked date range (checks IST past dates + active booking conflicts)
router.post('/', requireAdmin, requireRole(['admin', 'owner', 'manager']), async (req, res, next) => {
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
    if (startDate < getTodayIst()) {
      return res.status(400).json({ error: 'Blocked date range cannot start in the past (IST).' });
    }

    const room = await getRoomById(parsed.data.roomId);
    if (!room) return res.status(404).json({ error: 'Room not found.' });

    const conflicts = await findConflictingBookingsForBlock(room.id, startDate, endDate);
    if (conflicts.length > 0 && !parsed.data.allowConflictOverride) {
      return res.status(409).json({
        error: `${conflicts.length} active reservation(s) overlap these dates. Review them first or resubmit with allowConflictOverride: true.`,
        conflicts,
      });
    }

    const blockedUnits =
      parsed.data.blockedUnits && parsed.data.blockedUnits < room.totalUnits
        ? parsed.data.blockedUnits
        : null;

    const block = await createBlockedDateRecord({
      roomId: room.id,
      roomName: room.name,
      startDate,
      endDate,
      blockedUnits,
      reason: parsed.data.reason || 'Unavailable (managed by admin)',
    });

    await logAdminAction({
      admin: req.admin,
      action: 'availability.blocked',
      entityType: 'blocked_date',
      entityId: block.id,
      summary: `Blocked ${room.name} (${parsed.data.startDate} → ${parsed.data.endDate})`,
    });

    return res.status(201).json({ block, conflictWarnings: conflicts });
  } catch (err) {
    return next(err);
  }
});

// Admin: remove blocked date range
router.delete('/:id', requireAdmin, requireRole(['admin', 'owner', 'manager']), async (req, res, next) => {
  try {
    const deleted = await deleteBlockedDate(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Blocked date range not found.' });

    await logAdminAction({
      admin: req.admin,
      action: 'availability.unblocked',
      entityType: 'blocked_date',
      entityId: req.params.id,
      summary: `Removed blocked date range ${req.params.id}`,
    });

    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
