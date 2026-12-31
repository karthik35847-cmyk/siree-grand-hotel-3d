/**
 * Privacy-Conscious Analytics Preparation (DISABLED BY DEFAULT)
 *
 * No external analytics scripts are loaded, no cookies are set, and no personal
 * data is transmitted until:
 *   1. The hotel owner approves a specific analytics provider (e.g., Plausible,
 *      Umami, or GA4).
 *   2. A clear Privacy Notice / Cookie Consent choice is published on the site.
 *   3. VITE_ANALYTICS_ENABLED="true" is explicitly configured in production.
 */

export type AnalyticsEventName =
  | 'page_view'
  | 'section_view'
  | 'room_detail_open'
  | 'availability_checked'
  | 'booking_request_submitted'
  | 'enquiry_submitted'
  | 'directions_clicked'
  | 'hero_mood_changed'
  | 'room_3d_interacted';

const CONSENT_STORAGE_KEY = 'sgh_analytics_consent';

export function hasAnalyticsConsent(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(CONSENT_STORAGE_KEY) === 'granted';
  } catch {
    return false;
  }
}

export function isAnalyticsEnabled(): boolean {
  return (
    import.meta.env.VITE_ANALYTICS_ENABLED === 'true' &&
    hasAnalyticsConsent()
  );
}

/** Safe no-op until owner approves a provider, enables env flag, and user consents. */
export function trackEvent(
  name: AnalyticsEventName,
  properties?: Record<string, string | number | boolean>
): void {
  if (!isAnalyticsEnabled()) return;

  // Hook approved provider SDK here (never pass guest names, emails, or phone numbers).
  if (import.meta.env.DEV) {
    console.debug('[analytics:preview]', name, properties || {});
  }
}

/** Update browser tab title dynamically as visitors explore single-page sections. */
export function setSectionTitle(sectionTitle?: string): void {
  if (typeof document === 'undefined') return;
  document.title = sectionTitle
    ? `${sectionTitle} | Siree Grand Hotel — Mangalam, Tirupati`
    : 'Siree Grand Hotel | Hotel in Mangalam, Tirupati (517501)';
}
