import express from 'express';
import { listAdminActivityLogs, listNotifications } from '../utils/store.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Admin: inspect test-mode email notification outbox
router.get('/', requireAdmin, async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const notifications = await listNotifications(limit);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

// Admin: inspect recent admin activity logs (no secrets/passwords ever recorded)
router.get('/activity-logs', requireAdmin, async (req, res, next) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 60));
    const logs = await listAdminActivityLogs(limit);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

export default router;
