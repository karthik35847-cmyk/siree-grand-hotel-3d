# Deployment Preparation Guide — Siree Grand Hotel 3D

> **Important:** Nothing has been deployed automatically and no paid services have been provisioned. Follow this checklist only after the property owner verifies all business details and approves hosting costs.

## 1. Pre-Launch Owner Verification Gate
- [ ] Official business name, full street address, and verified Google Maps pin link.
- [ ] Verified phone number, email address, check-in/out times, and cancellation policy.
- [ ] Verified room categories, capacities, inventory units, amenities, and nightly tariffs.
- [ ] Real owner-approved photographs replacing concept visualizations in `client/public/images/` (and regenerate `og-share.jpg` / `instagram-card.jpg`).
- [ ] Verified HTTPS production domain replacing `https://sireegrandhotel.example` in:
  - `client/index.html` (`canonical`, `og:url`, `og:image`, `twitter:image`)
  - `client/public/sitemap.xml`
  - `client/public/robots.txt`
- [ ] Enable verified `Hotel` JSON-LD template from `docs/SEO_VERIFICATION_CHECKLIST.md`.

## 2. Required Production Environment Variables
Set these securely in your host's secret manager (never commit `.env` files to GitHub):

| Variable | Example / Note |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | `8080` (or platform-assigned port) |
| `SERVE_CLIENT` | `true` (serves `client/dist` + `/api/*` from one container) |
| `CLIENT_ORIGIN` | `https://your-verified-domain.com` |
| `MONGODB_URI` | Valid `mongodb+srv://...` Atlas URI (**URL-encode** special characters like `@`, `:`, `/`, `#` in the password!) |
| `JWT_SECRET` | Strong random string (32+ chars; generate with `openssl rand -hex 32`) |
| `EMAIL_MODE` | Keep `test` until owner approves a transactional email provider |
| `HOTEL_TAX_RATE` | `0` until verified GST/tax percentage is confirmed by the owner |

## 3. Single-Container Docker Deployment (Any Cloud Host)
```bash
docker build -t siree-grand-hotel-3d .
docker run -p 8080:8080 \
  -e NODE_ENV=production \
  -e SERVE_CLIENT=true \
  -e CLIENT_ORIGIN="https://your-verified-domain.com" \
  -e JWT_SECRET="REPLACE_WITH_32_PLUS_CHAR_RANDOM_SECRET" \
  -e MONGODB_URI="REPLACE_WITH_ENCODED_MONGODB_URI" \
  siree-grand-hotel-3d
```
Verify `/api/health` returns `{"ok": true, "storage": "mongodb", "emailMode": "test"}`.

## 4. Recommended Low-Cost / Free-Tier Hosting Options (Owner Choice)
- **Google Cloud Run** (build directly from the included `Dockerfile`; pay-per-request, scale-to-zero).
- **Render / Railway / Fly.io** (connect GitHub `main` branch + `Dockerfile`).
- Always confirm billing & custom domain settings directly with the owner before deploying.
