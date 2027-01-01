import { env } from '../config/env.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPricingSummary(booking) {
  if (booking.pricingStatus === 'quoted' && booking.totalAmount !== null && booking.totalAmount !== undefined) {
    const currency = booking.currency || 'INR';
    const base = `${currency} ${Number(booking.subtotal ?? 0).toLocaleString('en-IN')}`;
    const tax = Number(booking.taxAmount ?? 0) > 0
      ? ` + tax ${currency} ${Number(booking.taxAmount).toLocaleString('en-IN')}`
      : '';
    return `${currency} ${Number(booking.totalAmount).toLocaleString('en-IN')} (${base}${tax}) — pay at property / pending confirmation`;
  }
  return 'Pending owner tariff confirmation';
}

export function buildBookingEmail(eventType, booking, options = {}) {
  const ref = booking.reference;
  const note = options.note ? String(options.note).trim() : '';
  const pricingLine = formatPricingSummary(booking);

  let headline = 'Reservation Request Received';
  let subject = `[Siree Grand Hotel] Provisional Booking Request — ${ref}`;
  let lead = 'Thank you for your reservation request. Your dates are provisionally held pending review by Siree Grand Hotel.';

  if (eventType === 'booking_status_changed' && booking.status === 'confirmed') {
    headline = 'Reservation Confirmed';
    subject = `[Siree Grand Hotel] Booking Confirmed — ${ref}`;
    lead = 'Good news — your reservation has been confirmed by property management.';
  } else if (eventType === 'booking_status_changed' && booking.status === 'rejected') {
    headline = 'Reservation Request Declined';
    subject = `[Siree Grand Hotel] Booking Update — ${ref}`;
    lead = 'We are unable to confirm your reservation request for the selected dates.';
  } else if (eventType === 'booking_cancelled') {
    headline = 'Reservation Cancelled';
    subject = `[Siree Grand Hotel] Booking Cancelled — ${ref}`;
    lead = `This reservation has been cancelled${options.actor ? ` by ${options.actor}` : ''}. Those dates have been released back into availability.`;
  }

  const bodyText = [
    `Siree Grand Hotel — Mangalam, Tirupati, Andhra Pradesh 517501`,
    ``,
    headline,
    lead,
    ``,
    `Reference: ${ref}`,
    `Room: ${booking.roomName}`,
    `Check-In: ${booking.checkIn}`,
    `Check-Out: ${booking.checkOut} (${booking.nights} night(s))`,
    `Guests: ${booking.guests}`,
    `Status: ${String(booking.status).toUpperCase()}`,
    `Estimated Total: ${pricingLine}`,
    note ? `Note: ${note}` : null,
    ``,
    `Notice: Sent in TEST EMAIL MODE (no real email provider configured yet). No online payment has been charged.`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  const bodyHtml = `
    <div style="font-family: Georgia, serif; background:#121110; color:#F3EDE2; padding:28px; max-width:600px; margin:0 auto; border:1px solid #C9A96E;">
      <p style="font-size:11px; letter-spacing:3px; text-transform:uppercase; color:#C9A96E; margin:0;">Siree Grand Hotel · Mangalam, Tirupati</p>
      <h1 style="font-weight:400; font-size:26px; margin:12px 0 8px;">${escapeHtml(headline)}</h1>
      <p style="font-family: Arial, sans-serif; font-size:13px; color:#DFD6C7; line-height:1.6;">${escapeHtml(lead)}</p>
      <table style="width:100%; border-collapse:collapse; margin:20px 0; font-family: Arial, sans-serif; font-size:12px; color:#F3EDE2;">
        <tr><td style="padding:6px 0; color:#A49A8C;">Reference</td><td style="padding:6px 0; text-align:right; color:#E2C997;"><strong>${escapeHtml(ref)}</strong></td></tr>
        <tr><td style="padding:6px 0; color:#A49A8C;">Room</td><td style="padding:6px 0; text-align:right;">${escapeHtml(booking.roomName)}</td></tr>
        <tr><td style="padding:6px 0; color:#A49A8C;">Stay</td><td style="padding:6px 0; text-align:right;">${escapeHtml(booking.checkIn)} → ${escapeHtml(booking.checkOut)} (${booking.nights} night(s))</td></tr>
        <tr><td style="padding:6px 0; color:#A49A8C;">Guests</td><td style="padding:6px 0; text-align:right;">${booking.guests}</td></tr>
        <tr><td style="padding:6px 0; color:#A49A8C;">Status</td><td style="padding:6px 0; text-align:right; text-transform:uppercase;">${escapeHtml(booking.status)}</td></tr>
        <tr><td style="padding:6px 0; color:#A49A8C;">Estimated Total</td><td style="padding:6px 0; text-align:right;">${escapeHtml(pricingLine)}</td></tr>
      </table>
      ${note ? `<p style="font-family: Arial, sans-serif; font-size:12px; background:#211d1a; padding:10px 12px; color:#DFD6C7; border-left:2px solid #C9A96E;">Note: ${escapeHtml(note)}</p>` : ''}
      <p style="font-family: Arial, sans-serif; font-size:11px; color:#A49A8C; margin-top:20px;">Test mode preview only — no external email was sent and no online payment was charged.</p>
    </div>
  `.trim();

  return { subject, bodyText, bodyHtml, mode: env.emailMode || 'test' };
}
