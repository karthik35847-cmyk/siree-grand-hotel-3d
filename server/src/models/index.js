import mongoose from 'mongoose';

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
    details: { type: [String], default: [] },
    isProvisional: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    roomName: { type: String, required: true },
    checkIn: { type: Date, required: true, index: true },
    checkOut: { type: Date, required: true, index: true },
    nights: { type: Number, required: true, min: 1 },
    guests: { type: Number, required: true, min: 1, max: 12 },
    customerName: { type: String, required: true, trim: true, maxlength: 120 },
    customerEmail: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
    customerPhone: { type: String, required: true, trim: true, maxlength: 40 },
    specialRequests: { type: String, default: '', trim: true, maxlength: 800 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'pending',
      index: true,
    },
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
    role: { type: String, enum: ['admin'], default: 'admin' },
  },
  { timestamps: true }
);

export const Room = mongoose.models.Room || mongoose.model('Room', roomSchema);
export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
export const BlockedDate = mongoose.models.BlockedDate || mongoose.model('BlockedDate', blockedDateSchema);
export const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
export const AdminUser = mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema);
