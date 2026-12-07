# Karmika — Cooperative Workforce & Service Marketplace

Karmika is a full-stack cooperative workforce and local home-services marketplace that connects households and enterprises with verified skilled trade workers and service cooperatives. It combines location-based discovery, service booking, escrow-style payment workflows, biometric/face arrival verification, police background verification, and centralized platform governance.

---

## Problem Statement

Local home-service and skilled-trade markets often suffer from fragmented discovery, inconsistent pricing, lack of verified worker background checks, and limited transparency between households, workers, and service cooperatives.

## Objectives

- Provide a unified marketplace for households to discover, book, track, and review local skilled services.
- Empower skilled workers and labour cooperatives with structured onboarding, job dispatch, scheduling, and earnings tracking.
- Enforce trust and safety through document verification, police authority clearance workflows, and face-embedding arrival verification.
- Give platform administrators real-time telemetry, account moderation (duration-based blocking), and audit logging.

---

## User Roles

Karmika supports **5 distinct roles**:

1. **Household User / Customer (`user`)**: Browse local services, book jobs (including emergency requests), track active bookings, manage payments, save companies, message/video-call, and submit reviews.
2. **Skilled Worker (`worker`)**: Complete onboarding, manage skill profiles, set schedules, accept/complete jobs, submit arrival verification, and track earnings and performance.
3. **Company / Cooperative (`company`)**: Register cooperative/service organizations, manage workforce members, and assign workers to service requests.
4. **Police Verification Authority (`police`)**: Dedicated verification portal to inspect, approve, or reject worker and company background verification requests.
5. **System Administrator (`admin`)**: Full platform governance, user/worker/company oversight, duration-based account blocking/unblocking, system feature toggles, financial telemetry, and audit logs.

---

## Core Features

- **Role-Based Authentication & Onboarding**: JWT-based authentication (`PBKDF2` + SHA-256 WebCrypto password hashing), password reset flow, and role-specific onboarding gates.
- **Service Discovery & Booking**: Location-aware service discovery using Leaflet maps, standard and emergency service requests, and fair-dispatch / waterfall assignment flows.
- **Trust & Verification**:
  - Police verification portal for workers and companies.
  - Biometric 128-D face embedding and arrival verification modal.
  - Cloudinary-backed profile and document uploads.
- **Real-Time Communication**: In-app messaging and WebRTC/video call signaling module (`/api/v1/calls`).
- **Multi-Language Support**: Internationalization powered by `i18next` and `react-i18next`.
- **Admin Governance**: 11-section admin console with Recharts analytics, block history tracking, and system control settings.

---

## Technology Stack

### Frontend (`frontend/`)
- **Framework**: React 19, Vite 8
- **UI & Visualization**: Lucide React, Recharts, Leaflet & React-Leaflet
- **Internationalization**: `i18next`, `react-i18next`, `i18next-browser-languagedetector`
- **Media Uploads**: Cloudinary signed client uploads
- **Linting**: ESLint 10

### Backend (`backend/`)
- **Runtime**: Cloudflare Workers (`wrangler` with `nodejs_compat`)
- **Framework**: Hono 4.7 (TypeScript 5.7)
- **Validation**: Zod + `@hono/zod-validator`
- **Database & ORM**: Neon Serverless PostgreSQL (`@neondatabase/serverless`) + Drizzle ORM
- **Caching**: Upstash Redis (`@upstash/redis`) with automatic in-memory TTL fallback

---

## Architecture Overview

### Frontend Architecture
The frontend is a Single Page Application (SPA) built with Vite and React. Role-specific dashboards (`UserDashboard`, `WorkerDashboard`, `CompanyDashboard`, `PoliceDashboardHome`, `AdminDashboard`) and `BlockedPage` are routed from `src/App.jsx`, backed by modular API clients in `src/services/` and a centralized HTTP wrapper in `src/utils/apiClient.js`.

### Backend Architecture
The backend is a modular Hono REST API (`src/index.ts`) deployed on Cloudflare Workers. Routes are mounted under `/api/v1/`:
- `/api/v1/auth` — Signup, login, session verification (`/me`), password reset
- `/api/v1/onboarding` — Role selection and profile onboarding
- `/api/v1/user` — Customer dashboard, bookings, payments, reviews, saved companies
- `/api/v1/worker` — Worker profile, jobs, schedule, earnings, arrival verification
- `/api/v1/company` — Cooperative/company management and worker dispatch
- `/api/v1/police` — Police verification authority workflows
- `/api/v1/admin` — Platform administration, blocking, settings, and telemetry
- `/api/v1/calls` — Video/voice call signaling

All protected endpoints use `authMiddleware` (JWT verification + account block-status enforcement) and `requireRole(...)` / `requireOnboarding` guards.

### Database Architecture
PostgreSQL schemas are defined with Drizzle ORM in `backend/src/db/schema/`:
- `users.ts` — Core user accounts, roles, onboarding flags, password reset fields, block status
- `profiles.ts` — Extended profile data
- `dashboard.ts` — Services, bookings, reviews, payments, messages
- `worker.ts` — Worker skills, availability, documents, arrival/face verification
- `company.ts` — Company/cooperative profiles, locations, workforce links
- `police.ts` — Company and worker police verification records
- `admin.ts` — System settings, audit logs, bulk import batches
- `blockHistory.ts` — Account block/unblock audit trail

---

## Repository Structure

```text
Capstone-main/
├── backend/                  # Cloudflare Workers + Hono + Drizzle API
│   ├── drizzle/              # Generated SQL migrations
│   ├── src/
│   │   ├── db/               # Drizzle client & schema modules
│   │   ├── middlewares/      # Auth & error handling middlewares
│   │   ├── modules/          # Feature modules (auth, user, worker, company, police, admin, calls, onboarding)
│   │   ├── types/            # Cloudflare Worker environment bindings
│   │   ├── utils/            # Crypto, Redis cache, face verification, response helpers
│   │   └── index.ts          # Hono app entry point
│   ├── .dev.vars.example     # Backend environment variable template
│   ├── drizzle.config.ts
│   ├── package.json
│   └── wrangler.jsonc
├── frontend/                 # React + Vite SPA
│   ├── public/               # Static assets & _redirects
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── data/
│   │   ├── locales/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example          # Frontend environment variable template
│   ├── .env.production       # Production API URL configuration
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── .gitignore
├── README.md
└── vercel.json               # Root Vercel SPA build configuration
```

---

## Environment Variables

### Backend (Cloudflare Workers / Wrangler)

| Variable | Purpose | Runtime | Visibility |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Neon PostgreSQL connection string | Cloudflare Workers / Node scripts | Secret |
| `JWT_SECRET` | Secret key for HS256 JWT signing & verification | Cloudflare Workers | Secret |
| `ENVIRONMENT` | Runtime environment (`development` / `production`) | Cloudflare Workers | Public |
| `UPSTASH_REDIS_REST_URL` | Upstash Redis REST endpoint (optional) | Cloudflare Workers | Secret |
| `UPSTASH_REDIS_REST_TOKEN` | Upstash Redis REST token (optional) | Cloudflare Workers | Secret |
| `RESEND_API_KEY` | Resend API key for password reset emails (optional) | Cloudflare Workers | Secret |
| `ADMIN_SEED_PASSWORD` | Password used by `apply-admin-migration.mjs` | Local CLI script | Secret |
| `POLICE_SEED_PASSWORD` | Password used by `apply-police-migration.mjs` | Local CLI script | Secret |

- **Local setup**: Copy `backend/.dev.vars.example` to `backend/.dev.vars` and fill in your values.
- **Production setup**: Configure secrets via Cloudflare Workers (`npx wrangler secret put DATABASE_URL`, `npx wrangler secret put JWT_SECRET`, etc.).

### Frontend (Vite / Vercel)

| Variable | Purpose | Runtime | Visibility |
| :--- | :--- | :--- | :--- |
| `VITE_API_URL` | Base URL for backend API (`/api/v1`) | Browser (Vite build-time) | Public |
| `VITE_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for media uploads | Browser (Vite build-time) | Public |
| `VITE_CLOUDINARY_API_KEY` | Cloudinary API key | Browser (Vite build-time) | Public |
| `VITE_CLOUDINARY_API_SECRET` | Cloudinary API secret for client-side signing | Browser (Vite build-time) | Client-bundled |

- **Local setup**: Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_URL` (e.g. `http://localhost:8787/api/v1`).
- **Production setup**: Configure these environment variables in your Vercel project settings. Note that all `VITE_*` variables are embedded in the client bundle.

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm
- A Neon PostgreSQL database
- Cloudflare Wrangler CLI (included in `backend` devDependencies)

### 1. Backend Setup
```bash
cd backend
npm install
cp .dev.vars.example .dev.vars
# Edit .dev.vars with your DATABASE_URL and JWT_SECRET
npm run dev
```
The API will start on `http://localhost:8787`.

### 2. Database Setup & Migrations
```bash
cd backend
npm run db:push       # Push Drizzle schema to Neon PostgreSQL
# Or generate/apply SQL migrations:
npm run db:generate
npm run db:migrate
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env.local
# Edit .env.local with VITE_API_URL and Cloudinary settings
npm run dev
```
The frontend dev server will start on `http://localhost:5173`.

---

## Available Scripts

### Backend (`backend/`)
- `npm run dev` — Start local Cloudflare Workers dev server (`wrangler dev --ip 0.0.0.0 --port 8787`)
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run deploy` — Deploy backend to Cloudflare Workers (`wrangler deploy`)
- `npm run db:generate` / `db:migrate` / `db:push` / `db:studio` — Drizzle Kit database commands
- `npm run test:db` — Test database connectivity
- `npm run test:onboarding`, `test:user-dashboard`, `test:worker-suite`, `test:company-suite` — Integration test scripts (require running server/DB)

### Frontend (`frontend/`)
- `npm run dev` — Start Vite development server
- `npm run build` — Build production bundle into `frontend/dist`
- `npm run lint` — Run ESLint across the frontend codebase
- `npm run preview` — Preview production build locally

---

## Deployment

- **Backend (Cloudflare Workers)**:
  1. Configure production secrets (`DATABASE_URL`, `JWT_SECRET`, and optional Redis/Resend keys) using `wrangler secret put`.
  2. Run `npm run deploy` inside `backend/`.
- **Frontend (Vercel)**:
  1. Connect the repository to Vercel (root `vercel.json` builds `frontend/` and outputs `frontend/dist` with SPA rewrites).
  2. Set `VITE_API_URL` and Cloudinary `VITE_*` environment variables in Vercel Project Settings.

---

## Security Practices

- **No Hardcoded Secrets**: Database URLs, JWT secrets, and API credentials are loaded from environment variables / Cloudflare Worker secrets (`.dev.vars` and `.env*` files are gitignored).
- **Password Hashing**: Uses WebCrypto `PBKDF2` with SHA-256 (100,000 iterations, 16-byte random salt) and constant-time hash comparison.
- **Authentication & Authorization**: Every protected route enforces Bearer JWT verification (`HS256`), account block-status checks, onboarding completion, and role-based access control (`requireRole`).
- **Input Validation**: Request payloads are validated using Zod schemas via `@hono/zod-validator`.
