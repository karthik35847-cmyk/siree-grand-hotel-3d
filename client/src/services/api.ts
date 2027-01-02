import type {
  AdminActivityLogRecord,
  AdminProfile,
  AvailabilityResult,
  BlockedDateRecord,
  BookingRecord,
  EnquiryRecord,
  HotelRoom,
  NotificationLogRecord,
} from '../types';

const TOKEN_KEY = 'sgh_admin_token';

export function getStoredToken(): string {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string) {
  try {
    if (token) sessionStorage.setItem(TOKEN_KEY, token);
    else sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors in restricted contexts
  }
}

async function request<T>(path: string, options: RequestInit = {}, auth = false): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (auth) {
    const token = getStoredToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  health: () => request<{ ok: boolean; storage: string; emailMode?: string }>('/health'),

  // Public rooms
  getRooms: () => request<{ rooms: HotelRoom[] }>('/rooms'),

  // Availability & bookings
  checkAvailability: (params: {
    checkIn: string;
    checkOut: string;
    guests: number;
    roomId?: string;
  }) => {
    const qs = new URLSearchParams({
      checkIn: params.checkIn,
      checkOut: params.checkOut,
      guests: String(params.guests),
    });
    if (params.roomId) qs.set('roomId', params.roomId);
    return request<{
      checkIn: string;
      checkOut: string;
      nights: number;
      guests: number;
      results: AvailabilityResult[];
    }>(`/bookings/availability?${qs.toString()}`);
  },

  createBooking: (payload: {
    roomId: string;
    checkIn: string;
    checkOut: string;
    guests: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    specialRequests?: string;
    clientRequestId?: string;
  }) =>
    request<{ booking: BookingRecord; notificationMode?: string; deduplicated?: boolean }>(
      '/bookings',
      { method: 'POST', body: JSON.stringify(payload) }
    ),

  lookupBooking: (payload: { reference: string; email: string }) =>
    request<{ booking: BookingRecord }>('/bookings/lookup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Enquiries
  submitEnquiry: (payload: {
    name: string;
    email: string;
    phone?: string;
    subject?: string;
    message: string;
  }) => request<{ enquiry: EnquiryRecord }>('/enquiries', { method: 'POST', body: JSON.stringify(payload) }),

  // Auth
  authStatus: () => request<{ setupRequired: boolean }>('/auth/status'),
  setupAdmin: (payload: { name: string; email: string; password: string }) =>
    request<{ token: string; admin: AdminProfile }>('/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  loginAdmin: (payload: { email: string; password: string }) =>
    request<{ token: string; admin: AdminProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request<{ admin: AdminProfile }>('/auth/me', {}, true),

  // Admin: Rooms
  adminListRooms: () => request<{ rooms: HotelRoom[] }>('/rooms/all', {}, true),
  adminCreateRoom: (payload: Partial<HotelRoom>) =>
    request<{ room: HotelRoom }>('/rooms', { method: 'POST', body: JSON.stringify(payload) }, true),
  adminUpdateRoom: (id: string, payload: Partial<HotelRoom>) =>
    request<{ room: HotelRoom }>(`/rooms/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }, true),
  adminDeleteRoom: (id: string) => request<{ ok: boolean }>(`/rooms/${id}`, { method: 'DELETE' }, true),

  // Admin: Bookings
  adminListBookings: () => request<{ bookings: BookingRecord[] }>('/bookings', {}, true),
  adminUpdateBookingStatus: (id: string, status: BookingRecord['status'], note = '') =>
    request<{ booking: BookingRecord }>(
      `/bookings/${id}/status`,
      { method: 'PATCH', body: JSON.stringify({ status, note }) },
      true
    ),

  // Admin: Blocked dates
  adminListBlocks: () => request<{ blocks: BlockedDateRecord[] }>('/availability-blocks', {}, true),
  adminCreateBlock: (payload: {
    roomId: string;
    startDate: string;
    endDate: string;
    blockedUnits?: number | null;
    reason?: string;
    allowConflictOverride?: boolean;
  }) =>
    request<{ block: BlockedDateRecord }>(
      '/availability-blocks',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    ),
  adminDeleteBlock: (id: string) =>
    request<{ ok: boolean }>(`/availability-blocks/${id}`, { method: 'DELETE' }, true),

  // Admin: Enquiries
  adminListEnquiries: () => request<{ enquiries: EnquiryRecord[] }>('/enquiries', {}, true),
  adminUpdateEnquiryStatus: (id: string, status: EnquiryRecord['status']) =>
    request<{ enquiry: EnquiryRecord }>(
      `/enquiries/${id}/status`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
      true
    ),

  // Admin: Test-mode Email Outbox & Activity Logs
  adminListNotifications: () =>
    request<{ notifications: NotificationLogRecord[] }>('/notifications', {}, true),
  adminListActivityLogs: () =>
    request<{ logs: AdminActivityLogRecord[] }>('/notifications/activity-logs', {}, true),
};
