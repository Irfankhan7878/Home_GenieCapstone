# Cloudflare Workers Backend - Cooperative Workforce & Service Marketplace

> 📖 **Complete API Reference & Examples**: See [API_DOCUMENTATION.md](file:///c:/Users/prana/OneDrive/Desktop/CapstoneFinal/backend/API_DOCUMENTATION.md) for endpoint specs, request payloads, cURL commands, and response codes.

This backend is built specifically to run globally on **Cloudflare Workers**, utilizing **Hono**, **Neon Serverless PostgreSQL**, and **Drizzle ORM**.

---

## 🏗️ Architecture & Folder Structure

The project follows a **Domain-Driven Modular Architecture**. Every business feature (e.g., `auth`, `workers`, `services`, `bookings`) is self-contained inside `src/modules/` so future implementations plug in without coupling or clutter.

```
backend/
├── .dev.vars.example       # Template for local Cloudflare Workers secrets
├── .dev.vars               # Local secrets (git-ignored: DATABASE_URL, JWT_SECRET)
├── wrangler.jsonc          # Cloudflare Workers configuration
├── drizzle.config.ts       # Drizzle Kit migration configuration for Neon DB
├── drizzle/                # Generated SQL migration files
├── package.json            # Scripts & dependencies
├── tsconfig.json           # TypeScript configuration
└── src/
    ├── index.ts            # Entrypoint: Hono app, global CORS, error handling, router mounting
    ├── types/              # Global environment & context types
    │   └── env.ts          # Cloudflare Bindings (DATABASE_URL, JWT_SECRET) & Variables
    ├── db/                 # Database layer
    │   ├── index.ts        # Neon HTTP driver + Drizzle instance factory
    │   └── schema/         # Drizzle schema definitions
    │       ├── index.ts    # Schema barrel export
    │       └── users.ts    # Users table definition
    ├── middlewares/        # Custom middlewares
    │   ├── auth.middleware.ts  # JWT bearer token verification
    │   └── error.middleware.ts # Global JSON error handler
    ├── modules/            # Domain modules (scalable design)
    │   └── auth/           # Authentication domain
    │       ├── auth.routes.ts      # Hono route endpoints
    │       ├── auth.controller.ts  # Request & response controllers
    │       ├── auth.service.ts     # Business logic, password hashing, JWT
    │       └── auth.schema.ts      # Zod validation schemas
    └── utils/              # Shared utilities
        ├── crypto.ts       # WebCrypto PBKDF2/SHA-256 edge-compatible password hasher
        └── response.ts     # Standardized JSON response format
```

---

## 🚀 Getting Started

### 1. Configure Neon Database Connection

Copy `.dev.vars.example` to `.dev.vars`:

```bash
cp .dev.vars.example .dev.vars
```

Update `DATABASE_URL` in `.dev.vars` with your Neon PostgreSQL connection string:

```env
DATABASE_URL="postgresql://neondb_owner:YOUR_PASSWORD@ep-xyz.us-east-2.aws.neon.tech/neondb?sslmode=require"
JWT_SECRET="your-secure-jwt-secret"
ENVIRONMENT="development"
```

### 2. Verify Database Connection

Test your connection to Neon DB anytime:

```bash
npm run test:db
```

### 3. Run Database Migrations to Neon DB

Push the schema directly to your Neon database:

```bash
npm run db:push
```

Or generate and execute migrations:

```bash
npm run db:generate
npm run db:migrate
```

### 3. Start Local Development Server

```bash
npm run dev
```

Your Cloudflare Worker will start locally at `http://localhost:8787`.

---

## 📡 API Endpoints

### 1. Health Check
- **Endpoint**: `GET /api/v1/health`
- **Response**:
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": "2026-09-05T01:15:00.000Z"
  }
}
```

---

### 2. Signup
- **Endpoint**: `POST /api/v1/auth/signup`
- **Headers**: `Content-Type: application/json`
- **Payload**:
```json
{
  "name": "Jane Doe",
  "email": "jane.doe@example.com",
  "phoneNumber": "+1234567890",
  "password": "SecurePassword123"
}
```
*(Optional field: `"username": "janedoe"` — if omitted, a clean unique username is automatically generated)*

- **Success Response (201 Created)**:
```json
{
  "success": true,
  "message": "User registered successfully. Please log in.",
  "data": {
    "user": {
      "id": "18f9d0c2-...",
      "name": "Jane Doe",
      "username": "jane.doe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "+1234567890",
      "role": "customer",
      "createdAt": "2026-09-05T...",
      "updatedAt": "2026-09-05T..."
    }
  }
}
```

---

### 3. Login
- **Endpoint**: `POST /api/v1/auth/login`
- **Headers**: `Content-Type: application/json`
- **Payload Option A (using `identifier`)**:
```json
{
  "identifier": "jane.doe@example.com",
  "password": "SecurePassword123"
}
```
- **Payload Option B (using `email` or `username` specifically)**:
```json
{
  "email": "jane.doe@example.com",
  "password": "SecurePassword123"
}
```
OR
```json
{
  "username": "jane.doe_4812",
  "password": "SecurePassword123"
}
```

- **Success Response (200 OK)**:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "18f9d0c2-...",
      "name": "Jane Doe",
      "username": "jane.doe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "+1234567890",
      "role": "customer"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### 4. Current User Profile (Protected)
- **Endpoint**: `GET /api/v1/auth/me`
- **Headers**: `Authorization: Bearer <your-jwt-token>`
- **Success Response (200 OK)**:
```json
{
  "success": true,
  "message": "User profile retrieved successfully",
  "data": {
    "user": {
      "id": "18f9d0c2-...",
      "name": "Jane Doe",
      "username": "jane.doe_4812",
      "email": "jane.doe@example.com",
      "phoneNumber": "+1234567890",
      "role": "customer"
    }
  }
}
```

---

## 🧩 Adding New Features

To implement a new feature (e.g. `workers` or `services`):

1. **Add Schema**: Create `src/db/schema/workers.ts` and export it in `src/db/schema/index.ts`.
2. **Generate Migration**: Run `npm run db:generate` & `npm run db:push`.
3. **Create Module**: Inside `src/modules/workers/`:
   - `workers.schema.ts` (Zod validation)
   - `workers.service.ts` (DB queries & business logic)
   - `workers.controller.ts` (HTTP handlers)
   - `workers.routes.ts` (Hono router)
4. **Mount in `src/index.ts`**:
   ```ts
   import workersRouter from "./modules/workers/workers.routes";
   app.route("/api/v1/workers", workersRouter);
   ```

---

## 🌐 Deploying to Cloudflare Workers

1. Log in to Cloudflare CLI:
   ```bash
   npx wrangler login
   ```

2. Set production secrets in Cloudflare:
   ```bash
   npx wrangler secret put DATABASE_URL
   npx wrangler secret put JWT_SECRET
   ```

3. Deploy:
   ```bash
   npm run deploy
   ```
