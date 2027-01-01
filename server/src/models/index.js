import mongoose from 'mongoose';
import {
  ADMIN_ROLES,
  BOOKING_STATUSES,
  ROOM_AVAILABILITY_STATUSES,
} from '../utils/validators.js';

const roomSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    shortDescription: { type: String, required: true, trim: true, maxlength: 260 },
    description: { type: String, required: true, trim: true, maxlength: 1200 },
    maxGuests: { type: Number, required: true, min: 1, max: 12, default: 2 },
    totalUnits: { type: Number, required: true, min: 1, max: 50, default: 1 },
    pricePerNight: { type: Number, min: 0, default: null }, // null = pending owner confirmation
    currency: { type: String, default: 'INR', maxlength: 8 },
    bedLabel: { type: String, default: 'Configuration pending confirmation', maxlength: 80 },
    areaLabel: { type: String, default: 'Size pending confirmation', maxlength: 80 },
    imageUrl: { type: String, default: '/images/grand-suite.jpg' },
    gallery: { type: [String], default: [] },
    amenities: { type: [String], default: [] }, // Strictly owner-approved amenities only
    details: { type: [String], default: [] },
    availabilityStatus: {
      type: String,
      enum: ROOM_AVAILABILITY_STATUSES,
      default: 'available',
    },
    isProvisional: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: { type: String, enum: BOOKING_STATUSES, required: true },
    note: { type: String, default: '', maxlength: 400 },
    actor: { type: String, default: 'system', maxlength: 80 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    clientRequestId: { type: String, default: null, index: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    roomName: { type: String, required: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'CustomerUser', default: null, index: true },
    checkIn: { type: Date, required: true, index: true },
    checkOut: { type: Date, required: true, index: true },
    nights: { type: Number, required: true, min: 1 },
    guests: { type: Number, required: true, min: 1, max: 12 },
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    customerEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 160, index: true },
    customerPhone: { type: String, required: true, trim: true, maxlength: 40 },
    specialRequests: { type: String, default: '', trim: true, maxlength: 800 },
    // Server-calculated pricing snapshot (never trusted from client input)
    pricingStatus: {
      type: String,
      enum: ['quoted', 'pending_confirmation'],
      default: 'pending_confirmation',
    },
    pricePerNightSnapshot: { type: Number, min: 0, default: null },
    subtotal: { type: Number, min: 0, default: null },
    taxRate: { type: Number, min: 0, max: 50, default: 0 },
    taxAmount: { type: Number, min: 0, default: null },
    totalAmount: { type: Number, min: 0, default: null },
    currency: { type: String, default: 'INR', maxlength: 8 },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'pending',
      index: true,
    },
    decisionNote: { type: String, default: '', trim: true, maxlength: 400 },
    cancellationReason: { type: String, default: '', trim: true, maxlength: 400 },
    cancelledBy: { type: String, enum: ['customer', 'admin', null], default: null },
    cancelledAt: { type: Date, default: null },
    statusHistory: { type: [statusHistoryEntrySchema], default: [] },
    isProvisionalRequest: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const blockedDateSchema = new mongoose.Schema(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    roomName: { type: String, required: true },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date, required: true, index: true },
    blockedUnits: { type: Number, min: 1, default: null }, // null = block all units in category
    reason: { type: String, default: 'Unavailable (pending confirmation)', trim: true, maxlength: 200 },
  },
  { timestamps: true }
);

const enquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    subject: { type: String, default: 'General Enquiry', trim: true, maxlength: 140 },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    status: { type: String, enum: ['new', 'reviewed', 'archived'], default: 'new', index: true },
  },
  { timestamps: true }
);

const adminUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 160 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ADMIN_ROLES, default: 'owner' },
  },
  { timestamps: true }
);

const customerUserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 160 },
    phone: { type: String, default: '', trim: true, maxlength: 40 },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['customer'], default: 'customer' },
  },
  { timestamps: true }
);

const notificationLogSchema = new mongoose.Schema(
  {
    eventType: { type: String, required: true, index: true },
    to: { type: String, required: true, lowercase: true, trim: true },
    subject: { type: String, required: true },
    bodyText: { type: String, required: true },
    bodyHtml: { type: String, required: true },
    bookingReference: { type: String, default: '', index: true },
    mode: { type: String, default: 'test' },
    status: { type: String, default: 'queued_test' },
  },
  { timestamps: true }
);

const adminActivityLogSchema = new mongoose.Schema(
  {
    actorId: { type: String, required: true },
    actorEmail: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true },
    entityId: { type: String, default: '' },
    summary: { type: String, required: true, maxlength: 300 },
  },
  { timestamps: true }
);

export const Room = mongoose.models.Room || mongoose.model('Room', roomSchema);
export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
export const BlockedDate = mongoose.models.BlockedDate || mongoose.model('BlockedDate', blockedDateSchema);
export const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
export const AdminUser = mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema);
export const CustomerUser = mongoose.models.CustomerUser || mongoose.model('CustomerUser', customerUserSchema);
export const NotificationLog = mongoose.models.NotificationLog || mongoose.model('NotificationLog', notificationLogSchema);
export const AdminActivityLog = mongoose.models.AdminActivityLog || mongoose.model('AdminActivityLog', adminActivityLogSchema);
