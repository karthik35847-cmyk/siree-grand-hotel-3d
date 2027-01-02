import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  Users,
  Loader2,
  Search,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AvailabilityResult, BookingRecord, HotelRoom } from '../../types';

// Resolve calendar dates in India Standard Time (Asia/Kolkata) to match the backend
function getIstDateIso(offsetDays = 0): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const base = formatter.format(new Date()); // YYYY-MM-DD in IST
  const [y, m, d] = base.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return utc.toISOString().slice(0, 10);
}

function calcNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut || checkOut <= checkIn) return 0;
  const a = new Date(`${checkIn}T00:00:00Z`).getTime();
  const b = new Date(`${checkOut}T00:00:00Z`).getTime();
  return Math.max(0, Math.round((b - a) / (1000 * 60 * 60 * 24)));
}

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface BookingSectionProps {
  rooms: HotelRoom[];
  preselectedRoomId: string;
}

export function BookingSection({ rooms, preselectedRoomId }: BookingSectionProps) {
  const [checkIn, setCheckIn] = useState(() => getIstDateIso(2));
  const [checkOut, setCheckOut] = useState(() => getIstDateIso(4));
  const [guests, setGuests] = useState(2);
  const [chosenRoomId, setChosenRoomId] = useState('');
  const [lastPreselected, setLastPreselected] = useState(preselectedRoomId);

  const [availability, setAvailability] = useState<AvailabilityResult[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmed, setConfirmed] = useState<BookingRecord | null>(null);
  const [clientRequestId, setClientRequestId] = useState(() => createRequestId());

  // Guest booking lookup (reference + email)
  const [showLookup, setShowLookup] = useState(false);
  const [lookupRef, setLookupRef] = useState('');
  const [lookupEmail, setLookupEmail] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');
  const [lookupResult, setLookupResult] = useState<BookingRecord | null>(null);

  if (preselectedRoomId && preselectedRoomId !== lastPreselected) {
    setLastPreselected(preselectedRoomId);
    setChosenRoomId(preselectedRoomId);
    setAvailability(null);
    setConfirmed(null);
    setSubmitError('');
    setCheckError('');
    setClientRequestId(createRequestId());
  }

  const maxGuestCap = useMemo(
    () => Math.max(2, ...rooms.map((r) => r.maxGuests || 2)),
    [rooms]
  );

  const roomId = chosenRoomId || preselectedRoomId || rooms[0]?.id || '';
  const selectedRoom = rooms.find((r) => r.id === roomId);
  const selectedAvailability = availability?.find((a) => a.roomId === roomId);
  const invalidDates = Boolean(checkIn && checkOut && checkOut <= checkIn);
  const nights = calcNights(checkIn, checkOut);
  const todayIst = useMemo(() => getIstDateIso(0), []);

  const guestCapacityWarning =
    selectedRoom && guests > selectedRoom.maxGuests
      ? `Selected category supports up to ${selectedRoom.maxGuests} guest(s).`
      : '';

  const resetFeedback = () => {
    setAvailability(null);
    setCheckError('');
    setSubmitError('');
    setClientRequestId(createRequestId());
  };

  const handleCheckAvailability = async () => {
    if (invalidDates) {
      setCheckError('Check-out date must be at least 1 night after check-in.');
      setAvailability(null);
      return;
    }
    if (nights > 30) {
      setCheckError('Maximum stay per online request is 30 nights.');
      setAvailability(null);
      return;
    }
    setCheckError('');
    setSubmitError('');
    setConfirmed(null);
    setChecking(true);
    try {
      const data = await api.checkAvailability({ checkIn, checkOut, guests });
      setAvailability(data.results);
    } catch (err) {
      setAvailability(null);
      setCheckError(err instanceof Error ? err.message : 'Unable to check availability.');
    } finally {
      setChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (invalidDates) {
      setSubmitError('Check-out date must be at least 1 night after check-in.');
      return;
    }
    if (guestCapacityWarning) {
      setSubmitError(guestCapacityWarning);
      return;
    }
    setSubmitError('');
    setSubmitting(true);
    try {
      const { booking } = await api.createBooking({
        roomId,
        checkIn,
        checkOut,
        guests,
        customerName,
        customerEmail,
        customerPhone,
        specialRequests,
        clientRequestId,
      });
      setConfirmed(booking);
      setAvailability(null);
      setClientRequestId(createRequestId());
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit reservation request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError('');
    setLookupResult(null);
    setLookupLoading(true);
    try {
      const { booking } = await api.lookupBooking({
        reference: lookupRef.trim(),
        email: lookupEmail.trim(),
      });
      setLookupResult(booking);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'No matching booking found.');
    } finally {
      setLookupLoading(false);
    }
  };

  const formatQuote = () => {
    const serverPricing = selectedAvailability?.pricing;
    if (serverPricing?.pricingStatus === 'quoted' && serverPricing.totalAmount !== null) {
      return `${serverPricing.currency} ${serverPricing.totalAmount.toLocaleString('en-IN')} total`;
    }
    if (selectedRoom?.pricePerNight !== null && selectedRoom?.pricePerNight !== undefined && nights > 0) {
      return `Est. ₹${(selectedRoom.pricePerNight * nights).toLocaleString('en-IN')} (excl. taxes if applicable)`;
    }
    return 'Pending owner tariff confirmation';
  };

  const inputCls =
    'w-full min-h-[46px] border border-[#F3EDE2]/18 bg-[#121110] px-4 py-3 text-sm text-[#F3EDE2] placeholder:text-[#7c7469] focus:border-[#C9A96E] focus:outline-none transition-colors';

  return (
    <section
      id="booking"
      className="border-t border-[#C9A96E]/12 bg-[#121110] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
              <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
              Reservation Request
            </p>
            <h2 className="mt-4 font-display text-4xl font-normal tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
              Check Availability & Request a Stay
            </h2>
            <p className="mt-4 text-sm font-light leading-7 text-[#A49A8C]">
              Protected by live backend overlap validation (IST) and double-submit deduplication
              to prevent double bookings. All requests remain{' '}
              <span className="text-[#E2C997]">provisional</span> until confirmed by the property
              owner.
            </p>
          </div>
          <button
            type="button"
            id="toggle-booking-lookup-btn"
            onClick={() => setShowLookup((s) => !s)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start border border-[#C9A96E]/40 px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] text-[#E2C997] transition-colors hover:bg-[#C9A96E]/12 md:self-auto cursor-pointer"
          >
            <Search className="h-3.5 w-3.5" />
            {showLookup ? 'Hide Booking Lookup' : 'Track Existing Request'}
          </button>
        </div>

        {/* Privacy-safe booking lookup drawer (Reference + Email required) */}
        {showLookup && (
          <div className="mt-6 border border-[#C9A96E]/25 bg-[#1b1816] p-5 sm:p-7">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#C9A96E]">
              Look Up Reservation Status
            </p>
            <form onSubmit={handleLookup} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
              <div>
                <label htmlFor="lookup-ref" className="mb-1.5 block text-[10px] uppercase tracking-[0.2em] text-[#A49A8C]">
                  Booking Reference
                </label>
                <input
                  id="lookup-ref"
                  required
                  type="text"
                  value={lookupRef}
                  onChange={(e) => setLookupRef(e.target.value)}
                  placeholder="SGH-2027-XXXXXX"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="lookup-email" className="mb-1.5 block text-[10px] uppercase tracking-[0.2em] text-[#A49A8C]">
                  Booking Email
                </label>
                <input
                  id="lookup-email"
                  required
                  type="email"
                  autoComplete="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="name@example.com"
                  className={inputCls}
                />
              </div>
              <button
                type="submit"
                disabled={lookupLoading}
                className="inline-flex h-[46px] items-center justify-center gap-2 bg-[#C9A96E] px-5 text-xs font-medium uppercase tracking-[0.2em] text-[#121110] hover:bg-[#E2C997] disabled:opacity-60 cursor-pointer"
              >
                {lookupLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Find Booking
              </button>
            </form>

            {lookupError && (
              <p className="mt-3 text-xs text-red-200" role="alert">{lookupError}</p>
            )}

            {lookupResult && (
              <div className="mt-4 border-t border-[#F3EDE2]/10 pt-4 text-xs text-[#DFD6C7]">
                <p className="font-medium text-[#E2C997]">
                  {lookupResult.reference} · <span className="uppercase">{lookupResult.status}</span>
                </p>
                <p className="mt-1">
                  {lookupResult.roomName} · {lookupResult.checkIn} → {lookupResult.checkOut} ({lookupResult.nights} night{lookupResult.nights > 1 ? 's' : ''}, {lookupResult.guests} guest{lookupResult.guests > 1 ? 's' : ''})
                </p>
                <p className="mt-1 text-[#A49A8C]">
                  Total:{' '}
                  {lookupResult.pricingStatus === 'quoted' && typeof lookupResult.totalAmount === 'number'
                    ? `${lookupResult.currency || 'INR'} ${lookupResult.totalAmount.toLocaleString('en-IN')}`
                    : 'Pending owner tariff confirmation'}
                  {lookupResult.decisionNote ? ` · Note: ${lookupResult.decisionNote}` : ''}
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-10 border border-[#C9A96E]/20 bg-[#181614] p-5 sm:p-10">
          {/* Step 1: Date & Room Availability Check */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <div>
              <label htmlFor="booking-checkin" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
                Check-In (IST)
              </label>
              <input
                id="booking-checkin"
                type="date"
                min={todayIst}
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  resetFeedback();
                }}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="booking-checkout" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
                Check-Out (IST)
              </label>
              <input
                id="booking-checkout"
                type="date"
                min={checkIn || todayIst}
                value={checkOut}
                onChange={(e) => {
                  setCheckOut(e.target.value);
                  resetFeedback();
                }}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="booking-guests" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
                Guests
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A49A8C]" />
                <select
                  id="booking-guests"
                  value={guests}
                  onChange={(e) => {
                    setGuests(Number(e.target.value));
                    resetFeedback();
                  }}
                  className={`${inputCls} pl-10`}
                >
                  {Array.from({ length: maxGuestCap }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n} Guest{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="booking-room" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
                Room Category
              </label>
              <select
                id="booking-room"
                value={roomId}
                onChange={(e) => {
                  setChosenRoomId(e.target.value);
                  setSubmitError('');
                  setClientRequestId(createRequestId());
                }}
                className={inputCls}
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              id="check-availability-btn"
              onClick={handleCheckAvailability}
              disabled={checking}
              className="inline-flex h-[46px] items-center justify-center gap-2 border border-[#C9A96E] bg-[#C9A96E]/12 px-5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#E2C997] transition-colors hover:bg-[#C9A96E] hover:text-[#121110] disabled:opacity-60 cursor-pointer"
            >
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />}
              Verify Dates
            </button>
          </div>

          {checkError && (
            <div className="mt-5 flex items-start gap-2.5 border border-red-400/30 bg-red-950/30 p-3.5 text-xs text-red-200" role="alert" aria-live="polite">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{checkError}</span>
            </div>
          )}

          {/* Availability Check Feedback */}
          {availability && (
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#F3EDE2]/10 pt-6 md:grid-cols-3" aria-live="polite">
              {availability.map((item) => {
                const isSelected = item.roomId === roomId;
                return (
                  <button
                    key={item.roomId}
                    type="button"
                    onClick={() => {
                      setChosenRoomId(item.roomId);
                      setSubmitError('');
                    }}
                    className={`border p-4 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#C9A96E] bg-[#C9A96E]/10'
                        : 'border-[#F3EDE2]/12 bg-[#121110]/60 hover:border-[#C9A96E]/45'
                    }`}
                  >
                    <p className="text-xs font-medium text-[#F3EDE2]">{item.roomName}</p>
                    <p
                      className={`mt-1.5 text-[11px] ${
                        item.available ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {item.available
                        ? `Available for request (${item.remainingUnits} sample unit${item.remainingUnits > 1 ? 's' : ''})`
                        : item.reason || 'Unavailable'}
                    </p>
                  </button>
                );
              })}
            </div>
          )}

          {/* Confirmation Receipt */}
          {confirmed ? (
            <div className="mt-8 border border-[#C9A96E]/45 bg-[#211c16] p-6 sm:p-7" aria-live="polite">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#C9A96E]" />
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.26em] text-[#C9A96E]">
                    Provisional Request Received
                  </p>
                  <h3 className="mt-1 break-words font-display text-2xl text-[#F3EDE2] sm:text-3xl">
                    Reference: {confirmed.reference}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-[#DFD6C7]/85">
                    Thank you, {confirmed.customerName}. Your request for{' '}
                    <strong>{confirmed.roomName}</strong> from{' '}
                    <strong>{confirmed.checkIn}</strong> to <strong>{confirmed.checkOut}</strong> ({confirmed.nights} night{confirmed.nights > 1 ? 's' : ''},{' '}
                    {confirmed.guests} guest{confirmed.guests > 1 ? 's' : ''}) has been recorded and
                    those dates are held against double booking.
                  </p>
                  <p className="mt-2 text-xs text-[#E2C997]">
                    Estimated Total:{' '}
                    {confirmed.pricingStatus === 'quoted' && typeof confirmed.totalAmount === 'number'
                      ? `${confirmed.currency || 'INR'} ${confirmed.totalAmount.toLocaleString('en-IN')}`
                      : 'Pending owner tariff confirmation'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmed(null);
                      setClientRequestId(createRequestId());
                    }}
                    className="mt-5 min-h-[42px] border border-[#C9A96E]/50 px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] text-[#E2C997] hover:bg-[#C9A96E] hover:text-[#121110] cursor-pointer"
                  >
                    Make Another Request
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 border-t border-[#F3EDE2]/10 pt-8">
              {/* Pre-submission Booking Summary Strip */}
              <div className="mb-6 grid grid-cols-2 gap-4 border border-[#C9A96E]/18 bg-[#121110] p-4 text-xs sm:grid-cols-4">
                <div>
                  <span className="block text-[9px] uppercase tracking-[0.22em] text-[#A49A8C]">Room</span>
                  <span className="mt-1 block truncate text-[#F3EDE2]">{selectedRoom?.name || '—'}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-[0.22em] text-[#A49A8C]">Stay Length</span>
                  <span className="mt-1 block text-[#F3EDE2]">{nights > 0 ? `${nights} night${nights > 1 ? 's' : ''}` : 'Select dates'}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-[0.22em] text-[#A49A8C]">Occupancy</span>
                  <span className="mt-1 block text-[#F3EDE2]">{guests} guest{guests > 1 ? 's' : ''}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase tracking-[0.22em] text-[#A49A8C]">Estimated Total</span>
                  <span className="mt-1 block text-[#E2C997]">{formatQuote()}</span>
                </div>
              </div>

              {guestCapacityWarning && (
                <p className="mb-5 text-xs text-amber-300" role="alert">{guestCapacityWarning}</p>
              )}

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div>
                  <label htmlFor="guest-name" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                    Full Name *
                  </label>
                  <input
                    id="guest-name"
                    required
                    type="text"
                    autoComplete="name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="guest-email" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                    Email Address *
                  </label>
                  <input
                    id="guest-email"
                    required
                    type="email"
                    autoComplete="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="guest-phone" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                    Phone Number *
                  </label>
                  <input
                    id="guest-phone"
                    required
                    type="tel"
                    autoComplete="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 ..."
                    className={inputCls}
                  />
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="guest-notes" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                  Special Requests (Optional)
                </label>
                <textarea
                  id="guest-notes"
                  rows={2}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Share preferred arrival time or questions for the property..."
                  className={inputCls}
                />
              </div>

              {submitError && (
                <div className="mt-5 flex items-start gap-2.5 border border-red-400/35 bg-red-950/35 p-3.5 text-xs text-red-200" role="alert" aria-live="polite">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                <p className="text-[11px] text-[#A49A8C]">
                  No online payment is charged. This submits a validated provisional booking request.
                </p>
                <button
                  type="submit"
                  id="submit-booking-btn"
                  disabled={
                    submitting ||
                    invalidDates ||
                    Boolean(guestCapacityWarning) ||
                    (selectedAvailability ? !selectedAvailability.available : false)
                  }
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#C9A96E] px-8 py-3.5 text-xs font-medium uppercase tracking-[0.22em] text-[#121110] transition-colors hover:bg-[#E2C997] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Booking Request
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
