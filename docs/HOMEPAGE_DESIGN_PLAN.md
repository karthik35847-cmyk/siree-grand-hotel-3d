# Siree Grand Hotel — Homepage & Architecture Design Plan

> **Provisional Listing Notice:** Siree Grand Hotel (Mangalam, Tirupati, Andhra Pradesh, India – 517501) has not yet been independently verified. All visual concepts, room category labels, and placeholder fields are clearly marked as **pending owner confirmation**. No room prices, phone numbers, emails, star ratings, reviews, unverified facilities, or live availability counts are invented.

---

## 1. Visual Direction & Design System

Inspired by refined international boutique hospitality brands (Aman, Rosewood, Edition), the visual system emphasizes stillness, architectural depth, warm twilight lighting, and generous whitespace.

### Color Palette (CSS Custom Properties & Tailwind v4 `@theme`)
| Token | Hex | Role |
|---|---|---|
| **Deep Charcoal** | `#121110` / `#181614` | Primary canvas, hero twilight stage, dark architectural sections |
| **Warm Espresso (Dark Brown)** | `#241D17` / `#332921` | Secondary surfaces, room showcase slabs, dark timber cues |
| **Champagne Gold** | `#C9A96E` / `#DFC48F` | Precision hairlines, active focus rings, architectural uplighting, CTA highlights |
| **Warm Ivory** | `#F3EDE2` / `#E4DAC9` | Primary typography on dark surfaces, crisp high-contrast headings |
| **Muted Taupe** | `#A59B8D` | Secondary captions, provisional labels, metadata |

### Typography
- **Display / Editorial Serif**: `Cormorant Garamond` — refined high-contrast serif with generous letter-spacing for the hotel masthead, section headings, and numerals.
- **Body / Interface Sans**: `Inter` — calm geometric sans with clean legibility for navigation, booking controls, tables, and mobile interfaces.

---

## 2. Cinematic Homepage Composition (Section 1)

1. **Floating Architectural Navigation**
   - Minimal, single-line fixed top bar that starts transparent over the twilight 3D exterior and softly transitions to frosted deep charcoal (`rgba(18,17,16,0.82)`) on scroll.
   - Wordmark on left (`SIREE GRAND`), 5 crisp links in center (`About`, `Rooms`, `3D Suite`, `Gallery`, `Location`), compact action button (`Book Stay`) + discreet admin portal icon on right.
   - Mobile hamburger drawer with touch-friendly hit targets (`≥ 44px`).

2. **Full-Screen Interactive 3D Exterior Hero (`100svh`)**
   - Built with **Three.js + React Three Fiber + Drei** (procedural architectural model — zero external unverified `.glb` downloads, ultra-fast load):
     - Multi-tier modernist luxury hotel facade with deep charcoal stone plinth, warm ivory travertine columns, recessed bronze/walnut window bays, illuminated interior suite silhouettes glowing with soft amber light.
     - Grand cantilevered porte-cochère entrance canopy with champagne-gold soffit uplights and warm illuminated vestibule.
     - Tranquil foreground **reflecting pool** with gentle animated ripples catching the facade's golden glow.
     - Subtle sculpted rooftop pergola, low architectural planter walls, stylized palm trees swaying lightly in the evening breeze, and layered distant Tirupati hill silhouettes under a deep twilight sky dome.
     - Floating ambient dust/warm-light motes softly drifting across the courtyard.
   - **Cinematic Camera Choreography**:
     - Smooth introductory dolly-and-pan sweep on page load (`useFrame` damped interpolation).
     - Subtle pointer parallax on desktop and gentle continuous orbit drift so the scene breathes.
     - **ScrollTrigger integration**: as the visitor scrolls past the hero, the camera gracefully lifts and glides closer toward the glowing entrance while the hero typography softly recedes.
   - **Mobile & Non-WebGL Fallback**:
     - Automatic WebGL capability detection + React ErrorBoundary + `prefers-reduced-motion` check.
     - Adaptive pixel ratio (`dpr={[1, 1.5]}` on mobile, `[1, 2]` on desktop) and reduced particle count for Android performance.
     - Graceful full-bleed architectural twilight image (`hero_fallback.png`) with subtle CSS Ken Burns motion if WebGL is unavailable or context is lost.

3. **Animated Hero Title & Primary Actions**
   - Over the lower-left / centered calm negative space (so the illuminated 3D hotel architecture commands the frame):
     - Discrete provisional note in muted uppercase tracking: `Mangalam · Tirupati · Provisional Listing`
     - Staggered GSAP entrance for the monumental `<h1>`: **Siree Grand Hotel**
     - Short calm subtitle: *Architectural concept preview awaiting owner confirmation.*
     - Two clear CTAs:
       - **Explore Rooms** (champagne-gold primary button, smooth scroll to `#rooms`)
       - **Check Availability** (refined hairline ivory button, smooth scroll to `#booking`)
     - Subtle animated scroll cue line along the bottom edge.

---

## 3. Full Page Section Rhythm

1. **Cinematic Homepage (`#home`)** — 3D hotel exterior hero + animated title + primary CTAs.
2. **About Hotel (`#about`)** — Asymmetric editorial intro, provisional story clearly labeled, concept interior visual, GSAP scroll reveals.
3. **Rooms & Suites (`#rooms`)** — Interactive 3D-tilted room category cards (sample placeholders pending owner confirmation), gallery switcher modal, detail drawer, explicit *"Rate pending owner confirmation"* placeholders, availability check trigger.
4. **Interactive 3D Room Experience (`#room-3d`)** — Full interactive Three.js suite interior with OrbitControls rotation, camera viewpoint presets (*Overview*, *Bed*, *Lounge*, *Balcony*, *Lighting Mood*), furniture breakdown, smooth GSAP/lerp camera transitions, and mobile static fallback.
5. **Booking & Reservation Request (`#booking`)** — Check-in/check-out date pickers, guest counter, room selection, customer details, real backend validation (`POST /api/bookings`) with date-overlap double-booking prevention and booking reference confirmation. Clearly labeled provisional reservation request pending confirmation.
6. **Gallery (`#gallery`)** — Curated architectural concept gallery (Exterior, Bedroom Interiors, Reception, Lounge) with category filters and keyboard-accessible lightbox.
7. **Location (`#location`)** — Mangalam, Tirupati, Andhra Pradesh, India – 517501, interactive Google Maps embed for Mangalam Tirupati, note waiting for owner-supplied exact link/pin, and Directions button.
8. **Contact (`#contact`)** — Validated enquiry form connected to backend (`POST /api/enquiries`), explicit phone/email placeholders pending owner confirmation, provisional area address.
9. **Protected Admin Dashboard (`/admin` / Drawer Route)** — JWT-protected login, Room Management CRUD, Booking Management (approve/cancel/inspect with double-booking safety), Availability date-block management, and Customer Enquiry inbox.

---

## 4. Security, SEO & Performance Standards

- **Backend Security**: `helmet`, `cors` (restricted origin), `express-rate-limit`, `bcryptjs` password hashing, `jsonwebtoken` short-lived JWTs stored securely, `zod` input validation, atomic server-side overlap checks preventing double bookings.
- **No Exposed Secrets**: `MONGODB_URI`, `JWT_SECRET`, and initial admin credentials are loaded solely from environment variables (`.env`), never hardcoded or returned to the client.
- **SEO**: Unique `<title>`, meta description, Open Graph tags, `sitemap.xml`, `robots.txt`, single semantic `<h1>`, and **no** unverified `LocalBusiness` / `Hotel` JSON-LD emitted until verification (documented ready-to-enable template in `docs/SEO_VERIFICATION_CHECKLIST.md`).
- **Performance**: Lazy-loaded heavy 3D room bundle, adaptive DPR, GPU-friendly geometry instancing, `prefers-reduced-motion` support, responsive images.

---

## 5. Folder Architecture

```text
siree-grand-hotel-3d/
├── docs/
│   ├── HOMEPAGE_DESIGN_PLAN.md      # This document
│   └── SEO_VERIFICATION_CHECKLIST.md
├── client/                          # React + Vite + TypeScript + Tailwind + R3F + GSAP
│   ├── public/
│   │   ├── images/                  # Generated original architectural visualizations
│   │   ├── robots.txt
│   │   └── sitemap.xml
│   └── src/
│       ├── components/
│       │   ├── layout/              # Navbar, Footer, ProvisionalBanner
│       │   ├── three/               # HotelExteriorScene, SuiteInteriorScene, WebGLGuard
│       │   ├── sections/            # Hero, About, Rooms, Room3D, Booking, Gallery, Location, Contact
│       │   └── admin/               # Protected Admin Dashboard
│       ├── data/                    # Provisional room & gallery definitions
│       ├── services/                # Typed API client
│       ├── types/                   # Shared TypeScript interfaces
│       ├── index.css                # Design tokens, typography, animations
│       └── App.tsx
└── server/                          # Node.js + Express + MongoDB (Mongoose)
    └── src/
        ├── config/                  # DB connection + env loader
        ├── models/                  # AdminUser, Room, Booking, BlockedDate, Enquiry
        ├── middleware/              # Auth JWT guard, rate limit, error handler
        ├── routes/                  # auth, rooms, bookings, enquiries, health
        ├── utils/                   # Seed helper & overlap validation
        └── index.js                 # Express entrypoint
```
