import { useState } from 'react';
import { CalendarDays, CheckCircle2, AlertCircle, Users, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import type { AvailabilityResult, BookingRecord, HotelRoom } from '../../types';

function addDaysIso(offset: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

interface BookingSectionProps {
  rooms: HotelRoom[];
  preselectedRoomId: string;
}

export function BookingSection({ rooms, preselectedRoomId }: BookingSectionProps) {
  const [checkIn, setCheckIn] = useState(addDaysIso(2));
  const [checkOut, setCheckOut] = useState(addDaysIso(4));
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

  // Sync room selection cleanly when a user clicks "Check Dates" on a room card
  if (preselectedRoomId && preselectedRoomId !== lastPreselected) {
    setLastPreselected(preselectedRoomId);
    setChosenRoomId(preselectedRoomId);
    setAvailability(null);
    setConfirmed(null);
    setSubmitError('');
  }

  const roomId = chosenRoomId || preselectedRoomId || rooms[0]?.id || '';
  const selectedRoom = rooms.find((r) => r.id === roomId);
  const selectedAvailability = availability?.find((a) => a.roomId === roomId);
  const invalidDates = Boolean(checkIn && checkOut && checkOut <= checkIn);

  const handleCheckAvailability = async () => {
    if (invalidDates) {
      setCheckError('Check-out date must be at least 1 night after check-in.');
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
      });
      setConfirmed(booking);
      setAvailability(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit reservation request.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    'w-full border border-[#F3EDE2]/18 bg-[#121110] px-4 py-3 text-sm text-[#F3EDE2] placeholder:text-[#7c7469] focus:border-[#C9A96E] focus:outline-none transition-colors';

  return (
    <section
      id="booking"
      className="border-t border-[#C9A96E]/12 bg-[#121110] py-24 sm:py-32"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 text-[11px] uppercase tracking-[0.32em] text-[#C9A96E]">
            <span className="h-px w-8 bg-[#C9A96E]/70" aria-hidden="true" />
            Reservation Request
          </p>
          <h2 className="mt-4 font-display text-4xl font-normal tracking-[0.03em] text-[#F3EDE2] sm:text-5xl">
            Check Availability & Request a Stay
          </h2>
          <p className="mt-4 text-sm font-light leading-7 text-[#A49A8C]">
            Protected by live backend overlap validation to prevent double bookings on the same
            room category and date range. All requests remain{' '}
            <span className="text-[#E2C997]">provisional</span> until confirmed by the property
            owner with verified tariffs.
          </p>
        </div>

        <div className="mt-12 border border-[#C9A96E]/20 bg-[#181614] p-6 sm:p-10">
          {/* Step 1: Date & Room Availability Check */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5 lg:items-end">
            <div>
              <label htmlFor="booking-checkin" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
                Check-In
              </label>
              <input
                id="booking-checkin"
                type="date"
                min={addDaysIso(0)}
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  setAvailability(null);
                }}
                className={inputCls}
              />
            </div>

            <div>
              <label htmlFor="booking-checkout" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#C9A96E]">
                Check-Out
              </label>
              <input
                id="booking-checkout"
                type="date"
                min={checkIn || addDaysIso(1)}
                value={checkOut}
                onChange={(e) => {
                  setCheckOut(e.target.value);
                  setAvailability(null);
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
                    setAvailability(null);
                  }}
                  className={`${inputCls} pl-10`}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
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
              className="inline-flex h-[48px] items-center justify-center gap-2 border border-[#C9A96E] bg-[#C9A96E]/12 px-5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#E2C997] transition-colors hover:bg-[#C9A96E] hover:text-[#121110] disabled:opacity-60 cursor-pointer"
            >
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />}
              Verify Dates
            </button>
          </div>

          {checkError && (
            <div className="mt-5 flex items-start gap-2.5 border border-red-400/30 bg-red-950/30 p-3.5 text-xs text-red-200" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{checkError}</span>
            </div>
          )}

          {/* Availability Check Feedback */}
          {availability && (
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-[#F3EDE2]/10 pt-6 md:grid-cols-3">
              {availability.map((item) => {
                const isSelected = item.roomId === roomId;
                return (
                  <button
                    key={item.roomId}
                    type="button"
                    onClick={() => setChosenRoomId(item.roomId)}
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
            <div className="mt-8 border border-[#C9A96E]/45 bg-[#211c16] p-7">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#C9A96E]" />
                <div>
                  <p className="text-[10px] uppercase tracking-[0.26em] text-[#C9A96E]">
                    Provisional Request Received
                  </p>
                  <h3 className="mt-1 font-display text-3xl text-[#F3EDE2]">
                    Reference: {confirmed.reference}
                  </h3>
                  <p className="mt-2 text-xs leading-6 text-[#DFD6C7]/85">
                    Thank you, {confirmed.customerName}. Your request for{' '}
                    <strong>{confirmed.roomName}</strong> from{' '}
                    <strong>{confirmed.checkIn}</strong> to <strong>{confirmed.checkOut}</strong> ({confirmed.nights} night{confirmed.nights > 1 ? 's' : ''},{' '}
                    {confirmed.guests} guest{confirmed.guests > 1 ? 's' : ''}) has been recorded and
                    those dates are now reserved against double booking. Final tariff and confirmation
                    require owner verification.
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfirmed(null)}
                    className="mt-5 border border-[#C9A96E]/50 px-5 py-2.5 text-[11px] uppercase tracking-[0.2em] text-[#E2C997] hover:bg-[#C9A96E] hover:text-[#121110] cursor-pointer"
                  >
                    Make Another Request
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Step 2: Customer Details */
            <form onSubmit={handleSubmit} className="mt-8 border-t border-[#F3EDE2]/10 pt-8">
              <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <p className="text-xs uppercase tracking-[0.24em] text-[#DFD6C7]">
                  Guest Details · {selectedRoom?.name || 'Select room'}
                </p>
                <span className="text-xs text-[#E2C997]">
                  {selectedRoom?.pricePerNight !== null && selectedRoom?.pricePerNight !== undefined
                    ? `₹${selectedRoom.pricePerNight.toLocaleString('en-IN')} / night`
                    : 'Tariff pending owner confirmation'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                <div>
                  <label htmlFor="guest-name" className="mb-2 block text-[10px] uppercase tracking-[0.22em] text-[#A49A8C]">
                    Full Name *
                  </label>
                  <input
                    id="guest-name"
                    required
                    type="text"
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
                <div className="mt-5 flex items-start gap-2.5 border border-red-400/35 bg-red-950/35 p-3.5 text-xs text-red-200" role="alert">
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
                  disabled={submitting || (selectedAvailability ? !selectedAvailability.available : false)}
                  className="inline-flex w-full items-center justify-center gap-2 bg-[#C9A96E] px-8 py-4 text-xs font-medium uppercase tracking-[0.22em] text-[#121110] transition-colors hover:bg-[#E2C997] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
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
