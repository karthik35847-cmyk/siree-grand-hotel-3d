import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { countAdmins, createAdmin, findAdminByEmail, logAdminAction } from '../utils/store.js';
import { requireAdmin, signAdminToken } from '../middleware/auth.js';

const router = express.Router();

const bootstrapSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(10, 'Password must be at least 10 characters long.').max(120),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(120),
});

router.get('/status', async (_req, res, next) => {
  try {
    const totalAdmins = await countAdmins();
    res.json({ setupRequired: totalAdmins === 0 });
  } catch (err) {
    next(err);
  }
});

// One-time secure owner setup: only allowed when zero admin users exist yet.
router.post('/setup', async (req, res, next) => {
  try {
    const totalAdmins = await countAdmins();
    if (totalAdmins > 0) {
      return res.status(403).json({
        error: 'Initial admin account is already configured. Please sign in instead.',
      });
    }

    const parsed = bootstrapSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid setup fields.',
      });
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const admin = await createAdmin({
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: 'owner',
    });

    await logAdminAction({
      admin,
      action: 'auth.setup',
      entityType: 'admin',
      entityId: admin.id,
      summary: `Initial owner account created (${admin.email})`,
    });

    const token = signAdminToken(admin);
    return res.status(201).json({ token, admin });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Please enter a valid email and password.' });
    }

    const admin = await findAdminByEmail(parsed.data.email);
    if (!admin) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const ok = await bcrypt.compare(parsed.data.password, admin.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const safeAdmin = {
      id: String(admin._id || admin.id),
      name: admin.name,
      email: admin.email,
      role: admin.role,
    };

    await logAdminAction({
      admin: safeAdmin,
      action: 'auth.login',
      entityType: 'admin',
      entityId: safeAdmin.id,
      summary: `Admin signed in (${safeAdmin.email})`,
    });

    const token = signAdminToken(admin);
    return res.json({ token, admin: safeAdmin });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({
    admin: {
      id: req.admin.sub,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
    },
  });
});

export default router;
