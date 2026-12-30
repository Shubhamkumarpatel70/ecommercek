# Multi-Category Affiliate E-Commerce Platform

A production-ready MERN stack affiliate product discovery and management platform with three independent roles (`SUPER_ADMIN`, `ADMIN`, `CUSTOMER`).

## Project Structure

```text
affiliate-platform/
  client/   # React 18 + Vite + Tailwind CSS + TanStack Query + RHF + Zod
  server/   # Node.js + Express + MongoDB + Mongoose + JWT HTTP-only cookies
```

## Build Progress

- **Phase 1 (Complete):** Project setup, folder architecture, MongoDB connection, 13 Mongoose schemas with indexing/validation, Express security middleware, and full authentication API + client auth pages.
- **Phase 2 (Complete):** Role-based permission enforcement, protected route guards, and Super Admin initialization script.
- **Phases 3–7 (Complete):** Super Admin management, catalog (categories/brands/products/affiliate links), media uploads, public storefront discovery, and customer portal/wishlist.
- **Phase 8 (Complete):** Affiliate click redirect tracking (`/go/:linkId`), bot-filtered analytics API, CSV report exports, anonymous session tracking, and shared Admin/Super Admin Analytics dashboard.
- **Phase 9 (Complete):** Banners CRUD with scheduling, Contact Messages inbox, Newsletter subscriptions & CSV export, Website Settings (branding, contact, social, homepage toggles, policies, FAQs, SEO), plus public Contact, FAQ, Policy pages and homepage newsletter signup.

## Getting Started

### 1. Backend Setup

```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and strong JWT secrets
npm run dev
```

### 2. Frontend Setup

```bash
cd client
npm install
cp .env.example .env
npm run dev
```

### 3. Verify Health Endpoint

Open `http://localhost:5000/api/health` to confirm Express and MongoDB status.

### 4. Run API Smoke Tests

```bash
cd server
npm run test:smoke
```

### 5. Deployment Options

- **Docker Compose (local full stack):**
  ```bash
  # Ensure server/.env is configured first
  docker compose up --build
  ```
  Frontend is served via Nginx on `http://localhost:8080` (with `/api` and `/go` proxied to the backend), API on `http://localhost:5000`.
- **Render Blueprint:** Deploy directly using `render.yaml` (`affiliate-platform-api` + `affiliate-platform-web`).
- **Vercel (Frontend):** Import `client/` — `vercel.json` handles SPA rewrites and immutable asset caching. Set `VITE_API_BASE_URL` to your deployed API URL.
- **Newsletter Unsubscribe Link:** Point email templates to `https://<your-site>/unsubscribe?token=<unsubscribeToken>`.
- **SEO Endpoints:** Dynamic `/sitemap.xml` and `/robots.txt` are served by the backend (and proxied by Nginx in Docker).

### 6. Production Checklist

1. Set strong, distinct `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values (32+ random chars).
2. Set `NODE_ENV=production`, `MONGODB_URI` (MongoDB Atlas), and exact `CLIENT_URL` (HTTPS origin).
3. If frontend and backend are on different domains (e.g., Vercel + Render), set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none`.
4. Configure `CLOUDINARY_*` for image uploads and `SMTP_*` for verification/password-reset emails.
5. Run `npm run init:super-admin` once against your production database, then rotate `SUPER_ADMIN_PASSWORD` out of your runtime environment.
