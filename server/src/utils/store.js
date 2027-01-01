import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getStorageMode } from '../config/db.js';
import { env } from '../config/env.js';
import {
  Room,
  Booking,
  BlockedDate,
  Enquiry,
  AdminUser,
  CustomerUser,
  NotificationLog,
  AdminActivityLog,
} from '../models/index.js';
import { PROVISIONAL_ROOMS } from './seedData.js';
import { formatIsoDateOnly, rangesOverlap } from './dates.js';
import { buildBookingEmail } from './notifications.js';

// In-memory fallback collections (only used when MongoDB is unavailable)
const memory = {
  rooms: [],
  bookings: [],
  blockedDates: [],
  enquiries: [],
  admins: [],
  customers: [],
  notifications: [],
  activityLogs: [],
};

const makeId = () => crypto.randomBytes(12).toString('hex');

const serializeRoom = (r) => ({
  id: String(r._id || r.id),
  slug: r.slug,
  name: r.name,
  category: r.category,
  shortDescription: r.shortDescription,
  description: r.description,
  maxGuests: r.maxGuests,
  totalUnits: r.totalUnits,
  pricePerNight: r.pricePerNight ?? null,
  currency: r.currency || 'INR',
  bedLabel: r.bedLabel,
  areaLabel: r.areaLabel,
  imageUrl: r.imageUrl,
  gallery: Array.isArray(r.gallery) ? r.gallery : [],
  amenities: Array.isArray(r.amenities) ? r.amenities : [],
  details: Array.isArray(r.details) ? r.details : [],
  availabilityStatus: r.availabilityStatus || 'available',
  isProvisional: Boolean(r.isProvisional),
  active: Boolean(r.active),
  sortOrder: r.sortOrder ?? 0,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

const serializeBooking = (b) => ({
  id: String(b._id || b.id),
  reference: b.reference,
  roomId: String(b.roomId),
  roomName: b.roomName,
  customerId: b.customerId ? String(b.customerId) : null,
  checkIn: formatIsoDateOnly(b.checkIn),
  checkOut: formatIsoDateOnly(b.checkOut),
  nights: b.nights,
  guests: b.guests,
  customerName: b.customerName,
  customerEmail: b.customerEmail,
  customerPhone: b.customerPhone,
  specialRequests: b.specialRequests || '',
  pricingStatus: b.pricingStatus || 'pending_confirmation',
  pricePerNightSnapshot: b.pricePerNightSnapshot ?? null,
  subtotal: b.subtotal ?? null,
  taxRate: b.taxRate ?? 0,
  taxAmount: b.taxAmount ?? null,
  totalAmount: b.totalAmount ?? null,
  currency: b.currency || 'INR',
  status: b.status,
  decisionNote: b.decisionNote || '',
  cancellationReason: b.cancellationReason || '',
  cancelledBy: b.cancelledBy || null,
  cancelledAt: b.cancelledAt || null,
  statusHistory: Array.isArray(b.statusHistory)
    ? b.statusHistory.map((h) => ({
        status: h.status,
        note: h.note || '',
        actor: h.actor || 'system',
        at: h.at instanceof Date ? h.at.toISOString() : h.at,
      }))
    : [],
  isProvisionalRequest: Boolean(b.isProvisionalRequest),
  createdAt: b.createdAt,
  updatedAt: b.updatedAt,
});

const serializeBlock = (b) => ({
  id: String(b._id || b.id),
  roomId: String(b.roomId),
  roomName: b.roomName,
  startDate: formatIsoDateOnly(b.startDate),
  endDate: formatIsoDateOnly(b.endDate),
  blockedUnits: b.blockedUnits ?? null,
  reason: b.reason,
  createdAt: b.createdAt,
});

const serializeEnquiry = (e) => ({
  id: String(e._id || e.id),
  name: e.name,
  email: e.email,
  phone: e.phone || '',
  subject: e.subject,
  message: e.message,
  status: e.status,
  createdAt: e.createdAt,
});

const serializeCustomer = (c) => ({
  id: String(c._id || c.id),
  name: c.name,
  email: c.email,
  phone: c.phone || '',
  role: 'customer',
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

const serializeNotification = (n) => ({
  id: String(n._id || n.id),
  eventType: n.eventType,
  to: n.to,
  subject: n.subject,
  bodyText: n.bodyText,
  bookingReference: n.bookingReference || '',
  mode: n.mode || 'test',
  status: n.status || 'queued_test',
  createdAt: n.createdAt,
});

const serializeActivity = (a) => ({
  id: String(a._id || a.id),
  actorId: a.actorId,
  actorEmail: a.actorEmail,
  actorRole: a.actorRole,
  action: a.action,
  entityType: a.entityType,
  entityId: a.entityId || '',
  summary: a.summary,
  createdAt: a.createdAt,
});

/** Server-side pricing snapshot computation — never trusts client-supplied amounts. */
export function computePricingSnapshot(room, nights) {
  if (!room || room.pricePerNight === null || room.pricePerNight === undefined) {
    return {
      pricingStatus: 'pending_confirmation',
      pricePerNightSnapshot: null,
      subtotal: null,
      taxRate: env.hotelTaxRate,
      taxAmount: null,
      totalAmount: null,
      currency: room?.currency || 'INR',
    };
  }
  const nightly = Number(room.pricePerNight);
  const subtotal = Math.round(nightly * nights * 100) / 100;
  const taxRate = env.hotelTaxRate;
  const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100;
  const totalAmount = Math.round((subtotal + taxAmount) * 100) / 100;
  return {
    pricingStatus: 'quoted',
    pricePerNightSnapshot: nightly,
    subtotal,
    taxRate,
    taxAmount,
    totalAmount,
    currency: room.currency || 'INR',
  };
}

export async function initializeData() {
  if (getStorageMode() === 'mongodb') {
    const roomCount = await Room.countDocuments();
    if (roomCount === 0) {
      await Room.insertMany(PROVISIONAL_ROOMS);
      console.log('[seed] Inserted provisional placeholder room concepts into MongoDB.');
    }

    if (env.adminSeedEmail && env.adminSeedPassword && env.adminSeedPassword.length >= 10) {
      const existingAdmin = await AdminUser.findOne({ email: env.adminSeedEmail });
      if (!existingAdmin) {
        const passwordHash = await bcrypt.hash(env.adminSeedPassword, 12);
        await AdminUser.create({
          name: 'Property Admin',
          email: env.adminSeedEmail,
          passwordHash,
          role: 'owner',
        });
        console.log('[seed] Provisioned initial admin account from environment variables.');
      }
    }
    return;
  }

  if (memory.rooms.length === 0) {
    const now = new Date().toISOString();
    memory.rooms = PROVISIONAL_ROOMS.map((room) => ({
      ...room,
      id: makeId(),
      createdAt: now,
      updatedAt: now,
    }));
  }

  if (env.adminSeedEmail && env.adminSeedPassword && env.adminSeedPassword.length >= 10) {
    const existing = memory.admins.find((a) => a.email === env.adminSeedEmail);
    if (!existing) {
      const passwordHash = await bcrypt.hash(env.adminSeedPassword, 12);
      memory.admins.push({
        id: makeId(),
        name: 'Property Admin',
        email: env.adminSeedEmail,
        passwordHash,
        role: 'owner',
        createdAt: new Date().toISOString(),
      });
    }
  }
}

// --- Admins ---
export async function countAdmins() {
  if (getStorageMode() === 'mongodb') return AdminUser.countDocuments();
  return memory.admins.length;
}

export async function findAdminByEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (getStorageMode() === 'mongodb') return AdminUser.findOne({ email: normalized }).lean();
  return memory.admins.find((a) => a.email === normalized) || null;
}

export async function createAdmin({ name, email, passwordHash, role = 'owner' }) {
  const normalized = email.trim().toLowerCase();
  if (getStorageMode() === 'mongodb') {
    const doc = await AdminUser.create({ name, email: normalized, passwordHash, role });
    return { id: String(doc._id), name: doc.name, email: doc.email, role: doc.role };
  }
  const admin = { id: makeId(), name, email: normalized, passwordHash, role, createdAt: new Date().toISOString() };
  memory.admins.push(admin);
  return { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
}

// --- Customers ---
export async function findCustomerByEmail(email) {
  const normalized = email.trim().toLowerCase();
  if (getStorageMode() === 'mongodb') return CustomerUser.findOne({ email: normalized }).lean();
  return memory.customers.find((c) => c.email === normalized) || null;
}

export async function findCustomerById(id) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await CustomerUser.findById(id).lean();
      return doc ? serializeCustomer(doc) : null;
    } catch {
      return null;
    }
  }
  const found = memory.customers.find((c) => c.id === id);
  return found ? serializeCustomer(found) : null;
}

export async function createCustomer({ name, email, phone, passwordHash }) {
  const normalized = email.trim().toLowerCase();
  if (getStorageMode() === 'mongodb') {
    const doc = await CustomerUser.create({ name, email: normalized, phone: phone || '', passwordHash, role: 'customer' });
    return serializeCustomer(doc.toObject());
  }
  const now = new Date().toISOString();
  const customer = { id: makeId(), name, email: normalized, phone: phone || '', passwordHash, role: 'customer', createdAt: now, updatedAt: now };
  memory.customers.push(customer);
  return serializeCustomer(customer);
}

export async function updateCustomerProfile(id, patch) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await CustomerUser.findByIdAndUpdate(id, { $set: patch }, { new: true, runValidators: true }).lean();
      return doc ? serializeCustomer(doc) : null;
    } catch {
      return null;
    }
  }
  const idx = memory.customers.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  memory.customers[idx] = { ...memory.customers[idx], ...patch, updatedAt: new Date().toISOString() };
  return serializeCustomer(memory.customers[idx]);
}

// --- Rooms ---
export async function listRooms({ includeInactive = false } = {}) {
  if (getStorageMode() === 'mongodb') {
    const filter = includeInactive ? {} : { active: true };
    const docs = await Room.find(filter).sort({ sortOrder: 1, createdAt: 1 }).lean();
    return docs.map(serializeRoom);
  }
  return memory.rooms
    .filter((r) => includeInactive || r.active)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map(serializeRoom);
}

export async function getRoomById(id) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await Room.findById(id).lean();
      return doc ? serializeRoom(doc) : null;
    } catch {
      return null;
    }
  }
  const room = memory.rooms.find((r) => r.id === id);
  return room ? serializeRoom(room) : null;
}

export async function createRoom(data) {
  if (getStorageMode() === 'mongodb') {
    const doc = await Room.create(data);
    return serializeRoom(doc.toObject());
  }
  const now = new Date().toISOString();
  const room = { id: makeId(), ...data, createdAt: now, updatedAt: now };
  memory.rooms.push(room);
  return serializeRoom(room);
}

export async function updateRoom(id, patch) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await Room.findByIdAndUpdate(id, { $set: patch }, { new: true, runValidators: true }).lean();
      return doc ? serializeRoom(doc) : null;
    } catch (err) {
      if (err?.code === 11000) throw err;
      return null;
    }
  }
  const idx = memory.rooms.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  if (patch.slug && memory.rooms.some((r) => r.id !== id && r.slug === patch.slug)) {
    const dupErr = new Error('Duplicate slug');
    dupErr.code = 11000;
    throw dupErr;
  }
  memory.rooms[idx] = { ...memory.rooms[idx], ...patch, updatedAt: new Date().toISOString() };
  return serializeRoom(memory.rooms[idx]);
}

export async function countActiveBookingsForRoom(roomId) {
  if (getStorageMode() === 'mongodb') {
    try {
      return await Booking.countDocuments({ roomId, status: { $in: ['pending', 'confirmed'] } });
    } catch {
      return 0;
    }
  }
  return memory.bookings.filter(
    (b) => b.roomId === roomId && (b.status === 'pending' || b.status === 'confirmed')
  ).length;
}

export async function deleteRoom(id) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await Room.findByIdAndDelete(id).lean();
      return Boolean(doc);
    } catch {
      return false;
    }
  }
  const before = memory.rooms.length;
  memory.rooms = memory.rooms.filter((r) => r.id !== id);
  return memory.rooms.length < before;
}

// --- Availability & Overlap Check ---
export async function checkRoomAvailability(roomId, checkIn, checkOut, excludeBookingId = null) {
  const room = await getRoomById(roomId);
  if (!room || !room.active) {
    return { available: false, reason: 'Selected room is not currently available.', remainingUnits: 0, room: null };
  }

  if (room.availabilityStatus === 'maintenance' || room.availabilityStatus === 'unavailable') {
    return {
      available: false,
      reason: `Selected room is currently marked as ${room.availabilityStatus}.`,
      remainingUnits: 0,
      room,
    };
  }

  let activeBookings = [];
  let blocks = [];

  if (getStorageMode() === 'mongodb') {
    const bookingQuery = {
      roomId: room.id,
      status: { $in: ['pending', 'confirmed'] },
      checkIn: { $lt: checkOut },
      checkOut: { $gt: checkIn },
    };
    if (excludeBookingId) {
      bookingQuery._id = { $ne: excludeBookingId };
    }
    activeBookings = await Booking.find(bookingQuery).lean();
    blocks = await BlockedDate.find({
      roomId: room.id,
      startDate: { $lt: checkOut },
      endDate: { $gt: checkIn },
    }).lean();
  } else {
    activeBookings = memory.bookings.filter(
      (b) =>
        b.roomId === room.id &&
        b.id !== excludeBookingId &&
        (b.status === 'pending' || b.status === 'confirmed') &&
        rangesOverlap(new Date(b.checkIn), new Date(b.checkOut), checkIn, checkOut)
    );
    blocks = memory.blockedDates.filter(
      (bl) =>
        bl.roomId === room.id &&
        rangesOverlap(new Date(bl.startDate), new Date(bl.endDate), checkIn, checkOut)
    );
  }

  // Compute blocked units (null means full category blackout)
  const fullBlock = blocks.find((bl) => bl.blockedUnits === null || bl.blockedUnits === undefined);
  if (fullBlock) {
    return {
      available: false,
      reason: fullBlock.reason || 'These dates are currently blocked by property management.',
      remainingUnits: 0,
      room,
    };
  }

  const blockedUnitsCount = blocks.reduce((sum, bl) => sum + Number(bl.blockedUnits || 0), 0);
  const remainingUnits = Math.max(0, room.totalUnits - blockedUnitsCount - activeBookings.length);
  if (remainingUnits <= 0) {
    return {
      available: false,
      reason: 'All sample units for this room category are already reserved or blocked for those dates.',
      remainingUnits: 0,
      room,
    };
  }

  return { available: true, reason: null, remainingUnits, room };
}

export async function findConflictingBookingsForBlock(roomId, startDate, endDate) {
  if (getStorageMode() === 'mongodb') {
    const docs = await Booking.find({
      roomId,
      status: { $in: ['pending', 'confirmed'] },
      checkIn: { $lt: endDate },
      checkOut: { $gt: startDate },
    })
      .select('reference status checkIn checkOut')
      .lean();
    return docs.map((d) => ({
      reference: d.reference,
      status: d.status,
      checkIn: formatIsoDateOnly(d.checkIn),
      checkOut: formatIsoDateOnly(d.checkOut),
    }));
  }
  return memory.bookings
    .filter(
      (b) =>
        b.roomId === roomId &&
        (b.status === 'pending' || b.status === 'confirmed') &&
        rangesOverlap(new Date(b.checkIn), new Date(b.checkOut), startDate, endDate)
    )
    .map((b) => ({
      reference: b.reference,
      status: b.status,
      checkIn: formatIsoDateOnly(b.checkIn),
      checkOut: formatIsoDateOnly(b.checkOut),
    }));
}

// --- Bookings ---
export async function listBookings() {
  if (getStorageMode() === 'mongodb') {
    const docs = await Booking.find().sort({ createdAt: -1 }).lean();
    return docs.map(serializeBooking);
  }
  return [...memory.bookings]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(serializeBooking);
}

export async function getBookingById(id) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await Booking.findById(id).lean();
      return doc ? serializeBooking(doc) : null;
    } catch {
      return null;
    }
  }
  const found = memory.bookings.find((b) => b.id === id);
  return found ? serializeBooking(found) : null;
}

export async function findBookingByClientRequestId(clientRequestId) {
  if (!clientRequestId) return null;
  if (getStorageMode() === 'mongodb') {
    const doc = await Booking.findOne({ clientRequestId }).lean();
    return doc ? serializeBooking(doc) : null;
  }
  const found = memory.bookings.find((b) => b.clientRequestId === clientRequestId);
  return found ? serializeBooking(found) : null;
}

export async function findBookingByReferenceAndEmail(reference, email) {
  const normRef = reference.trim().toUpperCase();
  const normEmail = email.trim().toLowerCase();
  if (getStorageMode() === 'mongodb') {
    const doc = await Booking.findOne({ reference: normRef, customerEmail: normEmail }).lean();
    return doc ? serializeBooking(doc) : null;
  }
  const found = memory.bookings.find(
    (b) => b.reference.toUpperCase() === normRef && b.customerEmail.toLowerCase() === normEmail
  );
  return found ? serializeBooking(found) : null;
}

export async function listBookingsForCustomer(customerId, email) {
  const normEmail = email.trim().toLowerCase();
  if (getStorageMode() === 'mongodb') {
    const docs = await Booking.find({
      $or: [{ customerId }, { customerEmail: normEmail }],
    })
      .sort({ createdAt: -1 })
      .lean();
    return docs.map(serializeBooking);
  }
  return memory.bookings
    .filter((b) => b.customerId === customerId || b.customerEmail.toLowerCase() === normEmail)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(serializeBooking);
}

export async function createBookingRecord(data) {
  const now = new Date();
  const recordData = {
    ...data,
    statusHistory: [
      {
        status: data.status || 'pending',
        note: 'Provisional reservation request submitted',
        actor: data.customerId ? 'customer' : 'guest',
        at: now,
      },
    ],
  };
  if (getStorageMode() === 'mongodb') {
    const doc = await Booking.create(recordData);
    return serializeBooking(doc.toObject());
  }
  const booking = { id: makeId(), ...recordData, createdAt: now.toISOString(), updatedAt: now.toISOString() };
  memory.bookings.push(booking);
  return serializeBooking(booking);
}

export async function updateBookingStatus(id, status, { note = '', actor = 'admin', cancelledBy = null } = {}) {
  const now = new Date();
  const historyEntry = {
    status,
    note: note || '',
    actor,
    at: now,
  };

  if (getStorageMode() === 'mongodb') {
    try {
      const existing = await Booking.findById(id).lean();
      if (!existing) return { error: 'Booking not found.', statusCode: 404 };

      // Re-validate availability when restoring a cancelled or rejected booking
      if (
        (existing.status === 'cancelled' || existing.status === 'rejected') &&
        (status === 'pending' || status === 'confirmed')
      ) {
        const check = await checkRoomAvailability(
          String(existing.roomId),
          new Date(existing.checkIn),
          new Date(existing.checkOut),
          String(existing._id)
        );
        if (!check.available) {
          return { error: `Cannot reactivate booking: ${check.reason}`, statusCode: 409 };
        }
      }

      const patch = {
        status,
        ...(status === 'cancelled'
          ? { cancellationReason: note || '', cancelledBy: cancelledBy || actor, cancelledAt: now }
          : { decisionNote: note || existing.decisionNote || '' }),
      };

      const updated = await Booking.findByIdAndUpdate(
        id,
        { $set: patch, $push: { statusHistory: historyEntry } },
        { new: true }
      ).lean();
      return { booking: serializeBooking(updated) };
    } catch {
      return { error: 'Invalid booking identifier.', statusCode: 400 };
    }
  }

  const idx = memory.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return { error: 'Booking not found.', statusCode: 404 };

  const existing = memory.bookings[idx];
  if (
    (existing.status === 'cancelled' || existing.status === 'rejected') &&
    (status === 'pending' || status === 'confirmed')
  ) {
    const check = await checkRoomAvailability(
      existing.roomId,
      new Date(existing.checkIn),
      new Date(existing.checkOut),
      existing.id
    );
    if (!check.available) {
      return { error: `Cannot reactivate booking: ${check.reason}`, statusCode: 409 };
    }
  }

  memory.bookings[idx] = {
    ...existing,
    status,
    ...(status === 'cancelled'
      ? { cancellationReason: note || '', cancelledBy: cancelledBy || actor, cancelledAt: now.toISOString() }
      : { decisionNote: note || existing.decisionNote || '' }),
    statusHistory: [...(existing.statusHistory || []), historyEntry],
    updatedAt: now.toISOString(),
  };
  return { booking: serializeBooking(memory.bookings[idx]) };
}

// --- Blocked Dates ---
export async function listBlockedDates() {
  if (getStorageMode() === 'mongodb') {
    const docs = await BlockedDate.find().sort({ startDate: 1 }).lean();
    return docs.map(serializeBlock);
  }
  return [...memory.blockedDates]
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
    .map(serializeBlock);
}

export async function createBlockedDateRecord(data) {
  if (getStorageMode() === 'mongodb') {
    const doc = await BlockedDate.create(data);
    return serializeBlock(doc.toObject());
  }
  const block = { id: makeId(), ...data, createdAt: new Date().toISOString() };
  memory.blockedDates.push(block);
  return serializeBlock(block);
}

export async function deleteBlockedDate(id) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await BlockedDate.findByIdAndDelete(id).lean();
      return Boolean(doc);
    } catch {
      return false;
    }
  }
  const before = memory.blockedDates.length;
  memory.blockedDates = memory.blockedDates.filter((b) => b.id !== id);
  return memory.blockedDates.length < before;
}

// --- Enquiries ---
export async function listEnquiries() {
  if (getStorageMode() === 'mongodb') {
    const docs = await Enquiry.find().sort({ createdAt: -1 }).lean();
    return docs.map(serializeEnquiry);
  }
  return [...memory.enquiries]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map(serializeEnquiry);
}

export async function createEnquiryRecord(data) {
  if (getStorageMode() === 'mongodb') {
    const doc = await Enquiry.create(data);
    return serializeEnquiry(doc.toObject());
  }
  const enquiry = { id: makeId(), ...data, status: 'new', createdAt: new Date().toISOString() };
  memory.enquiries.push(enquiry);
  return serializeEnquiry(enquiry);
}

export async function updateEnquiryStatus(id, status) {
  if (getStorageMode() === 'mongodb') {
    try {
      const doc = await Enquiry.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
      return doc ? serializeEnquiry(doc) : null;
    } catch {
      return null;
    }
  }
  const idx = memory.enquiries.findIndex((e) => e.id === id);
  if (idx === -1) return null;
  memory.enquiries[idx] = { ...memory.enquiries[idx], status };
  return serializeEnquiry(memory.enquiries[idx]);
}

// --- Test-Mode Notification Outbox ---
export async function queueBookingNotification(eventType, booking, options = {}) {
  const email = buildBookingEmail(eventType, booking, options);
  const record = {
    eventType,
    to: booking.customerEmail,
    subject: email.subject,
    bodyText: email.bodyText,
    bodyHtml: email.bodyHtml,
    bookingReference: booking.reference,
    mode: email.mode,
    status: 'queued_test',
  };

  if (getStorageMode() === 'mongodb') {
    const doc = await NotificationLog.create(record);
    return serializeNotification(doc.toObject());
  }
  const item = { id: makeId(), ...record, createdAt: new Date().toISOString() };
  memory.notifications.push(item);
  return serializeNotification(item);
}

export async function listNotifications(limit = 50) {
  if (getStorageMode() === 'mongodb') {
    const docs = await NotificationLog.find().sort({ createdAt: -1 }).limit(limit).lean();
    return docs.map(serializeNotification);
  }
  return [...memory.notifications]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .map(serializeNotification);
}

// --- Admin Activity Logs (Never stores passwords/tokens/secrets) ---
export async function logAdminAction({ admin, action, entityType, entityId = '', summary }) {
  if (!admin) return null;
  const entry = {
    actorId: String(admin.sub || admin.id || 'unknown'),
    actorEmail: String(admin.email || 'unknown'),
    actorRole: String(admin.role || 'admin'),
    action,
    entityType,
    entityId: String(entityId || ''),
    summary: String(summary).slice(0, 300),
  };

  if (getStorageMode() === 'mongodb') {
    const doc = await AdminActivityLog.create(entry);
    return serializeActivity(doc.toObject());
  }
  const item = { id: makeId(), ...entry, createdAt: new Date().toISOString() };
  memory.activityLogs.push(item);
  return serializeActivity(item);
}

export async function listAdminActivityLogs(limit = 60) {
  if (getStorageMode() === 'mongodb') {
    const docs = await AdminActivityLog.find().sort({ createdAt: -1 }).limit(limit).lean();
    return docs.map(serializeActivity);
  }
  return [...memory.activityLogs]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, limit)
    .map(serializeActivity);
}
