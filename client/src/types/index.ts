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
  details: string[];
  isProvisional: boolean;
  active: boolean;
  sortOrder: number;
}

export interface AvailabilityResult {
  roomId: string;
  roomName: string;
  available: boolean;
  remainingUnits: number;
  maxGuests: number;
  reason: string | null;
}

export interface BookingRecord {
  id: string;
  reference: string;
  roomId: string;
  roomName: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  specialRequests: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  isProvisionalRequest: boolean;
  createdAt: string;
}

export interface BlockedDateRecord {
  id: string;
  roomId: string;
  roomName: string;
  startDate: string;
  endDate: string;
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
  role: 'admin';
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Exterior' | 'Bedrooms' | 'Reception' | 'Spaces';
  image: string;
  caption: string;
}
