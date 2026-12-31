import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in as admin.' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (!payload || payload.role !== 'admin') {
      return res.status(403).json({ error: 'Admin privileges required.' });
    }
    req.admin = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
  }
}

export function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: String(admin.id || admin._id),
      email: admin.email,
      name: admin.name,
      role: 'admin',
    },
    env.jwtSecret,
    { expiresIn: '8h' }
  );
}
