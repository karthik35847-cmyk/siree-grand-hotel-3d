import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getStorageMode } from '../config/db.js';
import { env } from '../config/env.js';
import { Room, Booking, BlockedDate, Enquiry, AdminUser } from '../models/index.js';
import { PROVISIONAL_ROOMS } from './seedData.js';
import { formatIsoDateOnly, rangesOverlap } from './dates.js';

// In-memory fallback collections (only used when MongoDB is unavailable)
const memory = {
  rooms: [],
  bookings: [],
  blockedDates: [],
  enquiries: [],
  admins: [],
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
  details: Array.isArray(r.details) ? r.details : [],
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
  checkIn: formatIsoDateOnly(b.checkIn),
  checkOut: formatIsoDateOnly(b.checkOut),
  nights: b.nights,
  guests: b.guests,
  customerName: b.customerName,
  customerEmail: b.customerEmail,
  customerPhone: b.customerPhone,
  specialRequests: b.specialRequests || '',
  status: b.status,
  isProvisionalRequest: Boolean(b.isProvisionalRequest),
  createdAt: b.createdAt,
});

const serializeBlock = (b) => ({
  id: String(b._id || b.id),
  roomId: String(b.roomId),
  roomName: b.roomName,
  startDate: formatIsoDateOnly(b.startDate),
  endDate: formatIsoDateOnly(b.endDate),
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
          role: 'admin',
        });
        console.log('[seed] Provisioned initial admin account from environment variables.');
      }
    }
    return;
  }

  // Memory fallback initialization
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
        role: 'admin',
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

export async function createAdmin({ name, email, passwordHash }) {
  const normalized = email.trim().toLowerCase();
  if (getStorageMode() === 'mongodb') {
    const doc = await AdminUser.create({ name, email: normalized, passwordHash, role: 'admin' });
    return { id: String(doc._id), name: doc.name, email: doc.email, role: doc.role };
  }
  const admin = { id: makeId(), name, email: normalized, passwordHash, role: 'admin', createdAt: new Date().toISOString() };
  memory.admins.push(admin);
  return { id: admin.id, name: admin.name, email: admin.email, role: admin.role };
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
    } catch {
      return null;
    }
  }
  const idx = memory.rooms.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  memory.rooms[idx] = { ...memory.rooms[idx], ...patch, updatedAt: new Date().toISOString() };
  return serializeRoom(memory.rooms[idx]);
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

  if (blocks.length > 0) {
    return {
      available: false,
      reason: blocks[0].reason || 'These dates are currently blocked by property management.',
      remainingUnits: 0,
      room,
    };
  }

  const remainingUnits = Math.max(0, room.totalUnits - activeBookings.length);
  if (remainingUnits <= 0) {
    return {
      available: false,
      reason: 'All sample units for this room category are already reserved for those dates.',
      remainingUnits: 0,
      room,
    };
  }

  return { available: true, reason: null, remainingUnits, room };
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

export async function createBookingRecord(data) {
  if (getStorageMode() === 'mongodb') {
    const doc = await Booking.create(data);
    return serializeBooking(doc.toObject());
  }
  const now = new Date().toISOString();
  const booking = { id: makeId(), ...data, createdAt: now, updatedAt: now };
  memory.bookings.push(booking);
  return serializeBooking(booking);
}

export async function updateBookingStatus(id, status) {
  if (getStorageMode() === 'mongodb') {
    try {
      const existing = await Booking.findById(id).lean();
      if (!existing) return { error: 'Booking not found.', statusCode: 404 };

      // Re-validate availability when restoring a cancelled booking
      if (existing.status === 'cancelled' && (status === 'pending' || status === 'confirmed')) {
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

      const updated = await Booking.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean();
      return { booking: serializeBooking(updated) };
    } catch {
      return { error: 'Invalid booking identifier.', statusCode: 400 };
    }
  }

  const idx = memory.bookings.findIndex((b) => b.id === id);
  if (idx === -1) return { error: 'Booking not found.', statusCode: 404 };

  const existing = memory.bookings[idx];
  if (existing.status === 'cancelled' && (status === 'pending' || status === 'confirmed')) {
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

  memory.bookings[idx] = { ...existing, status, updatedAt: new Date().toISOString() };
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
