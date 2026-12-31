# Local SEO, Social Sharing & Privacy-Conscious Analytics Plan

> **Integrity Rule:** Never publish invented ratings, customer reviews, phone numbers, room tariffs, facilities, or opening hours. Keep `Hotel` / `LocalBusiness` JSON-LD omitted until verified by the hotel owner (see `docs/SEO_VERIFICATION_CHECKLIST.md`).

## 1. Local Search Themes Prepared (Provisional Copy)
- **Brand:** Siree Grand Hotel
- **Locality:** Hotel in Mangalam, Tirupati (517501)
- **Accommodation intent:** Rooms in Tirupati · Hotel accommodation in Tirupati

## 2. Social Sharing Assets Ready
| Platform | File | Dimensions | Purpose |
|---|---|---|---|
| **WhatsApp / Facebook / LinkedIn / X** | `client/public/images/og-share.jpg` | `1200×630` | Branded twilight link preview card |
| **Instagram Feed (4:5 portrait)** | `client/public/images/instagram-card.jpg` | `1080×1350` | Branded luxury portrait graphic |
| **Apple / Mobile Home Screen** | `client/public/apple-touch-icon.png` | `180×180` | Gold SG monogram icon |
| **Browser Tab** | `client/public/favicon.svg` | Vector SVG | Crisp SG monogram favicon |

> **Reminder for WhatsApp / Facebook:** Before going live, replace `https://sireegrandhotel.example/` inside `client/index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`), `client/public/sitemap.xml`, and `client/public/robots.txt` with your verified HTTPS domain so scrapers resolve absolute URLs properly.

## 3. Privacy-Conscious Analytics Integration (Not Active Yet)
- Implemented as a **safe, zero-tracking stub** in `client/src/utils/analytics.ts`.
- Currently **disabled by default** (`VITE_ANALYTICS_ENABLED` is unset, zero external scripts loaded, zero cookies created).
- Recommended privacy-friendly options for owner approval before enabling:
  - **Plausible Analytics** or **Umami** (cookie-free, GDPR/DPDP-friendly).
  - Or **GA4** with an explicit opt-in consent banner and published Privacy Policy.
- Never send customer names, email addresses, phone numbers, or booking notes to analytics events.

## 4. Pre-Launch Owner Verification Steps
1. Replace placeholder domain `sireegrandhotel.example` with the verified domain.
2. Confirm full street address, Google Maps pin link, reception phone, official email, room tariffs, facilities, and check-in/out timings.
3. Swap concept visualizations in `client/public/images/` for owner-approved photography and regenerate `og-share.jpg` / `instagram-card.jpg`.
4. Add verified `Hotel` JSON-LD from `docs/SEO_VERIFICATION_CHECKLIST.md` to `client/index.html`.
5. Submit `sitemap.xml` to Google Search Console and verify Google Business Profile for **Mangalam, Tirupati**.
