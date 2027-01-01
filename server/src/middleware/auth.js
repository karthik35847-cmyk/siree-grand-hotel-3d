import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ADMIN_ROLES } from '../utils/validators.js';

function extractBearer(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : '';
}

export function requireAdmin(req, res, next) {
  const token = extractBearer(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in as admin.' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (!payload || !ADMIN_ROLES.includes(payload.role)) {
      return res.status(403).json({ error: 'Admin privileges required.' });
    }
    req.admin = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Your session is invalid or expired. Please sign in again.' });
  }
}

export function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.admin || !allowedRoles.includes(req.admin.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action.' });
    }
    return next();
  };
}

export function requireCustomer(req, res, next) {
  const token = extractBearer(req);
  if (!token) {
    return res.status(401).json({ error: 'Please sign in to your guest account.' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (!payload || payload.role !== 'customer') {
      return res.status(403).json({ error: 'Guest account authentication required.' });
    }
    req.customer = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Your guest session expired. Please sign in again.' });
  }
}

export function optionalCustomer(req, _res, next) {
  const token = extractBearer(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (payload && payload.role === 'customer') {
      req.customer = payload;
    }
  } catch {
    // Invalid optional token simply proceeds as anonymous guest request
  }
  return next();
}

export function signAdminToken(admin) {
  return jwt.sign(
    {
      sub: String(admin.id || admin._id),
      email: admin.email,
      name: admin.name,
      role: ADMIN_ROLES.includes(admin.role) ? admin.role : 'owner',
    },
    env.jwtSecret,
    { expiresIn: '8h' }
  );
}

export function signCustomerToken(customer) {
  return jwt.sign(
    {
      sub: String(customer.id || customer._id),
      email: customer.email,
      name: customer.name,
      role: 'customer',
    },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}
