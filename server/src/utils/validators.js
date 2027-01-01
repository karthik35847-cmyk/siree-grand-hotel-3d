import { z } from 'zod';

/**
 * Only permit safe relative image paths (/images/... or /uploads/...) or HTTPS URLs.
 * Rejects javascript:, data:, vbscript:, http://, or malformed URLs.
 */
export function isSafeImageUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 300) return false;
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/uploads/')) {
    return !trimmed.includes('..') && !/\s/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const safeImageUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(isSafeImageUrl, {
    message: 'Image URL must be a relative /images/ or /uploads/ path, or a valid https:// URL.',
  });

export const ROOM_AVAILABILITY_STATUSES = ['available', 'limited', 'maintenance', 'unavailable'];
export const BOOKING_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled'];
export const ADMIN_ROLES = ['admin', 'owner', 'manager', 'staff'];
