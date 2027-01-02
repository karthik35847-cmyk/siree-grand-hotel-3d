import { useCallback, useEffect, useState } from 'react';
import {
  X,
  LogOut,
  BedDouble,
  CalendarCheck,
  CalendarOff,
  Mail,
  Plus,
  Trash2,
  Pencil,
  Check,
  ShieldCheck,
  Loader2,
  AlertCircle,
  RefreshCw,
  Bell,
  History,
} from 'lucide-react';
import { api, getStoredToken, setStoredToken } from '../../services/api';
import type {
  AdminActivityLogRecord,
  AdminProfile,
  BlockedDateRecord,
  BookingRecord,
  EnquiryRecord,
  HotelRoom,
  NotificationLogRecord,
} from '../../types';

type Tab = 'bookings' | 'rooms' | 'availability' | 'enquiries' | 'emails' | 'activity';

interface AdminDashboardProps {
  open: boolean;
  onClose: () => void;
  onRoomsChanged: () => void;
}

export function AdminDashboard({ open, onClose, onRoomsChanged }: AdminDashboardProps) {
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [apiOffline, setApiOffline] = useState(false);
  const [setupRequired, setSetupRequired] = useState(false);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<Tab>('bookings');
  const [rooms, setRooms] = useState<HotelRoom[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [blocks, setBlocks] = useState<BlockedDateRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationLogRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<AdminActivityLogRecord[]>([]);
  const [panelError, setPanelError] = useState('');

  // Add room state
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomCategory, setNewRoomCategory] = useState('Standard Category');
  const [newRoomGuests, setNewRoomGuests] = useState(2);
  const [newRoomUnits, setNewRoomUnits] = useState(1);
  const [newRoomPrice, setNewRoomPrice] = useState('');

  // Edit room state
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editGuests, setEditGuests] = useState(2);
  const [editUnits, setEditUnits] = useState(1);
  const [editPrice, setEditPrice] = useState('');
  const [editActive, setEditActive] = useState(true);

  // Block date state
  const [blockRoomId, setBlockRoomId] = useState('');
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');
  const [blockReason, setBlockReason] = useState('Maintenance / unavailable');

  const refreshData = useCallback(async () => {
    setPanelError('');
    try {
      const [r, b, bl, e, n, l] = await Promise.all([
        api.adminListRooms(),
        api.adminListBookings(),
        api.adminListBlocks(),
        api.adminListEnquiries(),
        api.adminListNotifications().catch(() => ({ notifications: [] })),
        api.adminListActivityLogs().catch(() => ({ logs: [] })),
      ]);
      setRooms(r.rooms);
      setBookings(b.bookings);
      setBlocks(bl.blocks);
      setEnquiries(e.enquiries);
      setNotifications(n.notifications);
      setActivityLogs(l.logs);
      setBlockRoomId((prev) => prev || r.rooms[0]?.id || '');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Unable to load admin records.');
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    let active = true;

    async function checkAuth() {
      setLoadingAuth(true);
      setApiOffline(false);
      setAuthError('');
      try {
        const status = await api.authStatus();
        if (!active) return;
        setSetupRequired(status.setupRequired);

        if (getStoredToken()) {
          try {
            const { admin: profile } = await api.me();
            if (!active) return;
            setAdmin(profile);
            await refreshData();
          } catch {
            setStoredToken('');
            setAdmin(null);
          }
        }
      } catch (err) {
        if (active) {
          setApiOffline(true);
          setAuthError(err instanceof Error ? err.message : 'Could not reach API server.');
        }
      } finally {
        if (active) setLoadingAuth(false);
      }
    }

    checkAuth();
    return () => {
      active = false;
    };
  }, [open, refreshData, retryTick]);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = setupRequired
        ? await api.setupAdmin({ name: authName, email: authEmail, password: authPassword })
        : await api.loginAdmin({ email: authEmail, password: authPassword });
      setStoredToken(res.token);
      setAdmin(res.admin);
      setSetupRequired(false);
      setAuthPassword('');
      await refreshData();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setStoredToken('');
    setAdmin(null);
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setPanelError('');
    try {
      await api.adminCreateRoom({
        name: newRoomName,
        category: newRoomCategory,
        shortDescription: 'Owner-configured room category awaiting final copy review.',
        description: 'Room record created via the protected Admin Dashboard.',
        maxGuests: newRoomGuests,
        totalUnits: newRoomUnits,
        pricePerNight: newRoomPrice.trim() ? Number(newRoomPrice) : null,
        isProvisional: newRoomPrice.trim() === '',
        active: true,
      });
      setNewRoomName('');
      setNewRoomPrice('');
      await refreshData();
      onRoomsChanged();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not create room.');
    }
  };

  const startEditRoom = (r: HotelRoom) => {
    setEditingRoomId(r.id);
    setEditName(r.name);
    setEditGuests(r.maxGuests);
    setEditUnits(r.totalUnits);
    setEditPrice(r.pricePerNight !== null ? String(r.pricePerNight) : '');
    setEditActive(r.active);
  };

  const handleSaveRoom = async (id: string) => {
    setPanelError('');
    try {
      const parsedPrice = editPrice.trim() === '' ? null : Number(editPrice);
      await api.adminUpdateRoom(id, {
        name: editName,
        maxGuests: editGuests,
        totalUnits: editUnits,
        pricePerNight: parsedPrice,
        isProvisional: parsedPrice === null,
        active: editActive,
      });
      setEditingRoomId(null);
      await refreshData();
      onRoomsChanged();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not save room changes.');
    }
  };

  const handleDeleteRoom = async (id: string) => {
    setPanelError('');
    try {
      await api.adminDeleteRoom(id);
      await refreshData();
      onRoomsChanged();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not delete room.');
    }
  };

  const handleBookingStatus = async (id: string, status: BookingRecord['status']) => {
    setPanelError('');
    try {
      await api.adminUpdateBookingStatus(id, status);
      await refreshData();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not update booking status.');
    }
  };

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPanelError('');
    try {
      await api.adminCreateBlock({
        roomId: blockRoomId,
        startDate: blockStart,
        endDate: blockEnd,
        reason: blockReason,
      });
      setBlockStart('');
      setBlockEnd('');
      await refreshData();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not block dates.');
    }
  };

  const handleDeleteBlock = async (id: string) => {
    setPanelError('');
    try {
      await api.adminDeleteBlock(id);
      await refreshData();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not remove date block.');
    }
  };

  const handleEnquiryStatus = async (id: string, status: EnquiryRecord['status']) => {
    setPanelError('');
    try {
      await api.adminUpdateEnquiryStatus(id, status);
      await refreshData();
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Could not update enquiry.');
    }
  };

  const inputCls =
    'w-full border border-[#F3EDE2]/18 bg-[#121110] px-3.5 py-2.5 text-xs text-[#F3EDE2] focus:border-[#C9A96E] focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090807]/90 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Protected Admin Dashboard"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92svh] w-full max-w-6xl flex-col overflow-hidden border border-[#C9A96E]/30 bg-[#181614]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#C9A96E]/18 bg-[#121110] px-6 py-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-[#C9A96E]" />
            <div>
              <h2 className="font-display text-2xl text-[#F3EDE2]">Admin Portal</h2>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                Siree Grand Hotel · Protected Management
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {admin && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 border border-[#F3EDE2]/18 px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-[#DFD6C7] hover:border-[#C9A96E] hover:text-[#E2C997] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin dashboard"
              className="p-2 text-[#DFD6C7] hover:text-[#C9A96E] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loadingAuth ? (
            <div className="flex items-center justify-center py-20 text-xs uppercase tracking-[0.24em] text-[#A49A8C]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C9A96E]" />
              Checking authentication...
            </div>
          ) : apiOffline ? (
            <div className="mx-auto max-w-md py-12 text-center">
              <AlertCircle className="mx-auto h-9 w-9 text-[#C9A96E]" />
              <h3 className="mt-4 font-display text-3xl text-[#F3EDE2]">API Unreachable</h3>
              <p className="mt-2 text-xs leading-6 text-[#A49A8C]">
                {authError || 'Start the Express backend server to access the protected Admin Portal.'}
              </p>
              <button
                type="button"
                onClick={() => setRetryTick((t) => t + 1)}
                className="mt-6 inline-flex items-center gap-2 border border-[#C9A96E] px-6 py-3 text-xs uppercase tracking-[0.2em] text-[#E2C997] hover:bg-[#C9A96E] hover:text-[#121110] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Connection
              </button>
            </div>
          ) : !admin ? (
            <form onSubmit={handleAuthSubmit} className="mx-auto max-w-md py-8">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#C9A96E]">
                {setupRequired ? 'One-Time Owner Setup' : 'Admin Sign In'}
              </p>
              <h3 className="mt-2 font-display text-3xl text-[#F3EDE2]">
                {setupRequired ? 'Create Admin Credentials' : 'Authenticate to Continue'}
              </h3>
              <p className="mt-2 text-xs leading-6 text-[#A49A8C]">
                {setupRequired
                  ? 'No admin account exists yet. Create your secure owner account (password hashed with bcrypt, minimum 10 characters).'
                  : 'Sign in with your administrator email and password to manage rooms, bookings, blocked dates, and enquiries.'}
              </p>

              <div className="mt-6 space-y-4">
                {setupRequired && (
                  <div>
                    <label htmlFor="admin-setup-name" className="mb-1.5 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                      Admin Name
                    </label>
                    <input
                      id="admin-setup-name"
                      required
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Property Owner"
                      className={inputCls}
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="admin-email" className="mb-1.5 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                    Email
                  </label>
                  <input
                    id="admin-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="admin-password" className="mb-1.5 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                    Password
                  </label>
                  <input
                    id="admin-password"
                    required
                    type="password"
                    autoComplete={setupRequired ? 'new-password' : 'current-password'}
                    minLength={setupRequired ? 10 : 1}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder={setupRequired ? 'Minimum 10 characters' : 'Enter password'}
                    className={inputCls}
                  />
                </div>
              </div>

              {authError && (
                <div className="mt-4 flex items-start gap-2 border border-red-400/30 bg-red-950/30 p-3 text-xs text-red-200" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="mt-6 w-full bg-[#C9A96E] py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#121110] hover:bg-[#E2C997] disabled:opacity-60 cursor-pointer"
              >
                {authBusy ? 'Please wait...' : setupRequired ? 'Create Admin Account' : 'Sign In'}
              </button>
            </form>
          ) : (
            <div>
              {/* Tabs */}
              <div className="flex flex-wrap gap-2 border-b border-[#F3EDE2]/10 pb-4">
                {(
                  [
                    { id: 'bookings', label: `Bookings (${bookings.length})`, icon: CalendarCheck },
                    { id: 'rooms', label: `Rooms (${rooms.length})`, icon: BedDouble },
                    { id: 'availability', label: `Blocked (${blocks.length})`, icon: CalendarOff },
                    { id: 'enquiries', label: `Enquiries (${enquiries.length})`, icon: Mail },
                    { id: 'emails', label: `Test Emails (${notifications.length})`, icon: Bell },
                    { id: 'activity', label: `Activity (${activityLogs.length})`, icon: History },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`inline-flex items-center gap-2 border px-3.5 py-2 text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer ${
                        active
                          ? 'border-[#C9A96E] bg-[#C9A96E] text-[#121110]'
                          : 'border-[#F3EDE2]/15 text-[#DFD6C7] hover:border-[#C9A96E]/50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {panelError && (
                <div className="mt-4 flex items-start gap-2 border border-red-400/35 bg-red-950/35 p-3 text-xs text-red-200" role="alert">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{panelError}</span>
                </div>
              )}

              {/* Bookings Tab */}
              {tab === 'bookings' && (
                <div className="mt-6 space-y-3">
                  {bookings.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#A49A8C]">No booking requests yet.</p>
                  ) : (
                    bookings.map((b) => (
                      <div key={b.id} className="flex flex-col justify-between gap-4 border border-[#F3EDE2]/12 bg-[#121110] p-4 sm:flex-row sm:items-center">
                        <div className="min-w-0 text-xs">
                          <p className="break-words font-medium text-[#E2C997]">{b.reference} · {b.roomName}</p>
                          <p className="mt-1 break-words text-[#F3EDE2]">{b.customerName} ({b.customerEmail} · {b.customerPhone})</p>
                          <p className="mt-1 text-[#A49A8C]">
                            {b.checkIn} → {b.checkOut} ({b.nights} night{b.nights > 1 ? 's' : ''}, {b.guests} guest{b.guests > 1 ? 's' : ''}) ·{' '}
                            {b.pricingStatus === 'quoted' && typeof b.totalAmount === 'number'
                              ? `${b.currency || 'INR'} ${b.totalAmount.toLocaleString('en-IN')}`
                              : 'Tariff pending'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] ${
                            b.status === 'confirmed'
                              ? 'bg-emerald-950 text-emerald-300'
                              : b.status === 'cancelled' || b.status === 'rejected'
                              ? 'bg-red-950 text-red-300'
                              : 'bg-amber-950 text-amber-200'
                          }`}>
                            {b.status}
                          </span>
                          {b.status !== 'confirmed' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(b.id, 'confirmed')}
                              className="border border-emerald-400/40 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-emerald-200 hover:bg-emerald-900/50 cursor-pointer"
                            >
                              Confirm
                            </button>
                          )}
                          {b.status !== 'rejected' && b.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(b.id, 'rejected')}
                              className="border border-amber-400/40 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-amber-200 hover:bg-amber-900/50 cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                          {b.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleBookingStatus(b.id, 'cancelled')}
                              className="border border-red-400/40 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-red-200 hover:bg-red-900/50 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Rooms Tab (Full Create / Edit / Delete) */}
              {tab === 'rooms' && (
                <div className="mt-6 space-y-6">
                  <form onSubmit={handleCreateRoom} className="grid grid-cols-1 gap-3 border border-[#C9A96E]/20 bg-[#121110] p-4 sm:grid-cols-6 sm:items-end">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">Room Name</label>
                      <input required value={newRoomName} onChange={(e) => setNewRoomName(e.target.value)} placeholder="Garden Suite" className={inputCls} />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">Category</label>
                      <input required value={newRoomCategory} onChange={(e) => setNewRoomCategory(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">Guests / Units</label>
                      <div className="flex gap-1.5">
                        <input type="number" min={1} max={12} value={newRoomGuests} onChange={(e) => setNewRoomGuests(Number(e.target.value))} className={inputCls} title="Max guests" />
                        <input type="number" min={1} max={50} value={newRoomUnits} onChange={(e) => setNewRoomUnits(Number(e.target.value))} className={inputCls} title="Units" />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">Rate (INR, opt)</label>
                      <input type="number" min={0} value={newRoomPrice} onChange={(e) => setNewRoomPrice(e.target.value)} placeholder="Pending" className={inputCls} />
                    </div>
                    <button type="submit" className="inline-flex h-[38px] items-center justify-center gap-1.5 bg-[#C9A96E] px-4 text-[10px] font-medium uppercase tracking-[0.18em] text-[#121110] cursor-pointer">
                      <Plus className="h-3.5 w-3.5" /> Add Room
                    </button>
                  </form>

                  <div className="space-y-3">
                    {rooms.map((r) =>
                      editingRoomId === r.id ? (
                        <div key={r.id} className="grid grid-cols-1 gap-3 border border-[#C9A96E] bg-[#141210] p-4 sm:grid-cols-6 sm:items-end">
                          <div className="sm:col-span-2">
                            <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#C9A96E]">Name</label>
                            <input value={editName} onChange={(e) => setEditName(e.target.value)} className={inputCls} />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#C9A96E]">Guests / Units</label>
                            <div className="flex gap-1.5">
                              <input type="number" min={1} max={12} value={editGuests} onChange={(e) => setEditGuests(Number(e.target.value))} className={inputCls} />
                              <input type="number" min={1} max={50} value={editUnits} onChange={(e) => setEditUnits(Number(e.target.value))} className={inputCls} />
                            </div>
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#C9A96E]">Rate (INR)</label>
                            <input type="number" min={0} value={editPrice} onChange={(e) => setEditPrice(e.target.value)} placeholder="Pending" className={inputCls} />
                          </div>
                          <label className="flex items-center gap-2 pb-2 text-xs text-[#DFD6C7]">
                            <input type="checkbox" checked={editActive} onChange={(e) => setEditActive(e.target.checked)} />
                            Active
                          </label>
                          <div className="flex gap-1.5">
                            <button type="button" onClick={() => handleSaveRoom(r.id)} className="inline-flex h-[38px] flex-1 items-center justify-center gap-1 bg-[#C9A96E] px-2 text-[10px] font-medium uppercase tracking-[0.14em] text-[#121110] cursor-pointer">
                              <Check className="h-3.5 w-3.5" /> Save
                            </button>
                            <button type="button" onClick={() => setEditingRoomId(null)} className="h-[38px] border border-[#F3EDE2]/20 px-3 text-[10px] uppercase text-[#DFD6C7] cursor-pointer">
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div key={r.id} className="flex flex-col justify-between gap-3 border border-[#F3EDE2]/12 bg-[#121110] p-4 sm:flex-row sm:items-center">
                          <div className="text-xs">
                            <p className="font-medium text-[#F3EDE2]">
                              {r.name}{' '}
                              {!r.active && <span className="ml-2 text-[10px] uppercase text-amber-300">(Hidden)</span>}
                            </p>
                            <p className="mt-0.5 text-[#A49A8C]">
                              {r.category} · Max {r.maxGuests} guests · {r.totalUnits} unit(s) ·{' '}
                              {r.pricePerNight !== null ? `₹${r.pricePerNight.toLocaleString('en-IN')}` : 'Rate pending'}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => startEditRoom(r)}
                              className="inline-flex items-center gap-1.5 border border-[#C9A96E]/40 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-[#E2C997] hover:bg-[#C9A96E]/15 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRoom(r.id)}
                              className="inline-flex items-center gap-1.5 border border-red-400/35 px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] text-red-200 hover:bg-red-900/40 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" /> Delete
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Availability Blocks Tab */}
              {tab === 'availability' && (
                <div className="mt-6 space-y-6">
                  <form onSubmit={handleCreateBlock} className="grid grid-cols-1 gap-3 border border-[#C9A96E]/20 bg-[#121110] p-4 sm:grid-cols-5 sm:items-end">
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">Room</label>
                      <select value={blockRoomId} onChange={(e) => setBlockRoomId(e.target.value)} className={inputCls}>
                        {rooms.map((r) => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">Start</label>
                      <input required type="date" value={blockStart} onChange={(e) => setBlockStart(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">End</label>
                      <input required type="date" value={blockEnd} onChange={(e) => setBlockEnd(e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] uppercase tracking-[0.18em] text-[#A49A8C]">Reason</label>
                      <input value={blockReason} onChange={(e) => setBlockReason(e.target.value)} className={inputCls} />
                    </div>
                    <button type="submit" className="h-[38px] bg-[#C9A96E] px-4 text-[10px] font-medium uppercase tracking-[0.18em] text-[#121110] cursor-pointer">
                      Block Dates
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {blocks.length === 0 ? (
                      <p className="py-8 text-center text-xs text-[#A49A8C]">No blocked date ranges.</p>
                    ) : (
                      blocks.map((bl) => (
                        <div key={bl.id} className="flex items-center justify-between border border-[#F3EDE2]/12 bg-[#121110] p-4 text-xs">
                          <div>
                            <p className="text-[#F3EDE2]">{bl.roomName}: {bl.startDate} → {bl.endDate}</p>
                            <p className="text-[#A49A8C]">{bl.reason}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteBlock(bl.id)}
                            className="border border-red-400/35 px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-red-200 cursor-pointer"
                          >
                            Unblock
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Enquiries Tab */}
              {tab === 'enquiries' && (
                <div className="mt-6 space-y-3">
                  {enquiries.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#A49A8C]">No customer enquiries yet.</p>
                  ) : (
                    enquiries.map((enq) => (
                      <div key={enq.id} className="border border-[#F3EDE2]/12 bg-[#121110] p-4 text-xs">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                          <p className="font-medium text-[#E2C997]">{enq.subject} — {enq.name}</p>
                          <div className="flex gap-2">
                            {(['new', 'reviewed', 'archived'] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleEnquiryStatus(enq.id, st)}
                                className={`border px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                                  enq.status === st
                                    ? 'border-[#C9A96E] bg-[#C9A96E] text-[#121110]'
                                    : 'border-[#F3EDE2]/15 text-[#A49A8C]'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                        <p className="mt-1 text-[#A49A8C]">{enq.email} {enq.phone ? `· ${enq.phone}` : ''}</p>
                        <p className="mt-2.5 leading-6 text-[#DFD6C7]">{enq.message}</p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Test-Mode Email Outbox Tab */}
              {tab === 'emails' && (
                <div className="mt-6 space-y-3">
                  <p className="text-[11px] text-[#A49A8C]">
                    Test email mode only — no external emails are sent until an owner-approved provider is configured.
                  </p>
                  {notifications.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#A49A8C]">No queued test emails yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="border border-[#F3EDE2]/12 bg-[#121110] p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium text-[#E2C997]">{n.subject}</p>
                          <span className="bg-[#C9A96E]/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-[#E2C997]">
                            {n.mode} · {n.status}
                          </span>
                        </div>
                        <p className="mt-1 text-[#A49A8C]">To: {n.to} {n.bookingReference ? `· Ref: ${n.bookingReference}` : ''}</p>
                        <pre className="mt-2 whitespace-pre-wrap font-sans text-[11px] leading-5 text-[#DFD6C7]/85">{n.bodyText}</pre>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* Admin Activity Log Tab */}
              {tab === 'activity' && (
                <div className="mt-6 space-y-2.5">
                  {activityLogs.length === 0 ? (
                    <p className="py-10 text-center text-xs text-[#A49A8C]">No admin activity recorded yet.</p>
                  ) : (
                    activityLogs.map((log) => (
                      <div key={log.id} className="flex flex-col justify-between gap-1 border border-[#F3EDE2]/12 bg-[#121110] p-3.5 text-xs sm:flex-row sm:items-center">
                        <div>
                          <span className="font-medium text-[#E2C997]">{log.action}</span>{' '}
                          <span className="text-[#DFD6C7]">— {log.summary}</span>
                        </div>
                        <span className="text-[11px] text-[#A49A8C]">
                          {log.actorEmail} ({log.actorRole})
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
