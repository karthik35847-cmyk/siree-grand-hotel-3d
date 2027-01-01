// Date helpers normalized to UTC midnight calendar dates (YYYY-MM-DD),
// while resolving "today" in India Standard Time (Asia/Kolkata, UTC+05:30)
// for Tirupati guests.

export const HOTEL_TIME_ZONE = 'Asia/Kolkata';

export function parseIsoDateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  ) {
    return null;
  }
  return date;
}

export function formatIsoDateOnly(date) {
  const d = date instanceof Date ? date : new Date(date);
  return d.toISOString().slice(0, 10);
}

/** Returns today's calendar date in Asia/Kolkata (IST) as a UTC-midnight Date object. */
export function getTodayIst() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: HOTEL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const iso = formatter.format(new Date()); // YYYY-MM-DD
  return parseIsoDateOnly(iso);
}

// Keep alias exported for backwards compatibility with any existing imports
export const getTodayUtc = getTodayIst;

export function nightsBetween(checkIn, checkOut) {
  const ms = checkOut.getTime() - checkIn.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

// Strict half-open interval overlap [startA, endA) vs [startB, endB)
// So a guest checking out on June 5 does NOT block a new guest checking in on June 5.
export function rangesOverlap(startA, endA, startB, endB) {
  return startA.getTime() < endB.getTime() && endA.getTime() > startB.getTime();
}
