export type RoomAvailabilityStatus = 'available' | 'limited' | 'maintenance' | 'unavailable';
export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

export interface HotelRoom {
  id: string;
  slug: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  maxGuests: number;
  totalUnits: number;
  pricePerNight: number | null;
  currency: string;
  bedLabel: string;
  areaLabel: string;
  imageUrl: string;
  gallery: string[];
  amenities?: string[];
  details: string[];
  availabilityStatus?: RoomAvailabilityStatus;
  isProvisional: boolean;
  active: boolean;
  sortOrder: number;
}

export interface PricingSnapshot {
  pricingStatus: 'quoted' | 'pending_confirmation';
  pricePerNightSnapshot: number | null;
  subtotal: number | null;
  taxRate: number;
  taxAmount: number | null;
  totalAmount: number | null;
  currency: string;
}

export interface AvailabilityResult {
  roomId: string;
  roomName: string;
  available: boolean;
  remainingUnits: number;
  maxGuests: number;
  availabilityStatus?: RoomAvailabilityStatus;
  pricing?: PricingSnapshot;
  reason: string | null;
}

export interface StatusHistoryEntry {
  status: BookingStatus;
  note: string;
  actor: string;
  at: string;
}

export interface BookingRecord {
  id: string;
  reference: string;
  roomId: string;
  roomName: string;
  customerId?: string | null;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  specialRequests: string;
  pricingStatus?: 'quoted' | 'pending_confirmation';
  pricePerNightSnapshot?: number | null;
  subtotal?: number | null;
  taxRate?: number;
  taxAmount?: number | null;
  totalAmount?: number | null;
  currency?: string;
  status: BookingStatus;
  decisionNote?: string;
  cancellationReason?: string;
  cancelledBy?: 'customer' | 'admin' | null;
  cancelledAt?: string | null;
  statusHistory?: StatusHistoryEntry[];
  isProvisionalRequest: boolean;
  createdAt: string;
}

export interface BlockedDateRecord {
  id: string;
  roomId: string;
  roomName: string;
  startDate: string;
  endDate: string;
  blockedUnits?: number | null;
  reason: string;
  createdAt: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed' | 'archived';
  createdAt: string;
}

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'owner' | 'manager' | 'staff';
}

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer';
}

export interface NotificationLogRecord {
  id: string;
  eventType: string;
  to: string;
  subject: string;
  bodyText: string;
  bookingReference: string;
  mode: string;
  status: string;
  createdAt: string;
}

export interface AdminActivityLogRecord {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Exterior' | 'Bedrooms' | 'Reception' | 'Spaces';
  image: string;
  caption: string;
}
