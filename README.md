# Siree Grand Hotel — 3D Luxury Website (`siree-grand-hotel-3d`)

A cinematic 3D hotel website concept built for **Siree Grand Hotel** (Mangalam, Tirupati, Andhra Pradesh, India – 517501).

> **Important Provisional Listing Notice:** Business details have not yet been independently verified. Room rates, phone numbers, email addresses, star ratings, reviews, facilities, exact street address, and live availability are intentionally left as placeholders awaiting owner confirmation.

## Folder Structure

```text
siree-grand-hotel-3d/
├── docs/
│   ├── HOMEPAGE_DESIGN_PLAN.md      # Full homepage & design system plan
│   └── SEO_VERIFICATION_CHECKLIST.md # Pre-launch SEO & JSON-LD checklist
├── client/                          # React + Vite + TypeScript + Tailwind v4 + R3F + GSAP
│   ├── public/images/               # Original generated concept visualizations
│   ├── public/robots.txt
│   ├── public/sitemap.xml
│   └── src/
└── server/                          # Node.js + Express + MongoDB (Mongoose) + JWT
    ├── .env.example                 # Copy to .env for local configuration
    └── src/
```

## Quick Start (Local Development)

### 1. Start the Backend API (`server/`)
```bash
cd server
cp .env.example .env
# Optional: set MONGODB_URI and a random 32+ char JWT_SECRET in .env
npm install
npm run dev
```
The API runs on `http://localhost:5000`. If `MONGODB_URI` is left blank, it safely runs in temporary in-memory mode so you can still test bookings, double-booking protection, enquiries, and admin setup.

### 2. Start the Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```
The frontend runs on `http://localhost:5173` and automatically proxies `/api/*` requests to `http://localhost:5000`.

### 3. Admin Dashboard Setup
Click **Admin** in the top navigation bar. On first launch when zero admins exist, the portal guides you through creating your own administrator account (hashed with `bcryptjs`, minimum 10-character password). No default passwords are hardcoded.

## Key Features Included
- **Cinematic 3D Exterior Hero** — procedural twilight hotel architecture, glowing suite bays, cantilevered porte-cochère, animated reflecting pool, swaying palms, floating warm motes, GSAP ScrollTrigger camera motion, and automatic static fallback for non-WebGL / reduced-motion devices.
- **Interactive 3D Suite Viewer** — orbit/zoom, camera presets, and lighting moods (*Twilight*, *Warm Evening*, *Morning*).
- **Rooms & Suites** — 3D-tilting cards, gallery carousel modal, and provisional rate placeholders.
- **Double-Booking-Safe Reservations** — server-side date overlap checks per room with mutex locking so overlapping requests return HTTP `409`.
- **Gallery, Location & Contact** — category filter + keyboard lightbox, Mangalam Tirupati (517501) map embed, directions button, and validated enquiry form.
- **Protected Admin Portal** — JWT-secured room CRUD, booking status management, blocked date ranges, and customer enquiry inbox.
- **SEO & Security** — clean meta tags, `robots.txt`, `sitemap.xml`, `helmet`, `cors`, `express-rate-limit`, `zod`, and no unverified `LocalBusiness` JSON-LD emitted until verified.
