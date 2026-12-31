import express from 'express';
import { z } from 'zod';
import {
  createEnquiryRecord,
  listEnquiries,
  updateEnquiryStatus,
} from '../utils/store.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z.string().trim().max(40).optional(),
  subject: z.string().trim().min(2).max(140).optional(),
  message: z.string().trim().min(8, 'Please enter a short message (at least 8 characters).').max(2000),
});

// Public: submit customer enquiry
router.post('/', async (req, res, next) => {
  try {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid enquiry form.' });
    }
    const enquiry = await createEnquiryRecord({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || '',
      subject: parsed.data.subject || 'General Enquiry',
      message: parsed.data.message,
    });
    return res.status(201).json({ enquiry });
  } catch (err) {
    return next(err);
  }
});

// Admin: list enquiries
router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const enquiries = await listEnquiries();
    res.json({ enquiries });
  } catch (err) {
    next(err);
  }
});

// Admin: update enquiry status
router.patch('/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const parsed = z.object({ status: z.enum(['new', 'reviewed', 'archived']) }).safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid enquiry status.' });
    }
    const updated = await updateEnquiryStatus(req.params.id, parsed.data.status);
    if (!updated) return res.status(404).json({ error: 'Enquiry not found.' });
    return res.json({ enquiry: updated });
  } catch (err) {
    return next(err);
  }
});

export default router;
