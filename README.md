# Whiteboard Application

A full-stack whiteboard app where users can register/login, upload images onto an infinite canvas, and have their board state persist per user. The backend exposes a small REST API (auth, whiteboard save/load, uploads) and the frontend is a Next.js UI that talks to it via a same-origin `/api` proxy.

Full‑stack whiteboard (infinite canvas for images) with:

- Email/password auth via httpOnly cookie sessions
- Image upload (PNG/JPEG/WebP) stored on disk and served from `/uploads/*`
- Persistent per-user “board state” stored in SQLite

This repo is split into a Fastify backend and a Next.js (App Router) frontend.

---

## Tech stack

**Backend**

- Runtime: Node.js 20+
- Web framework: Fastify
- Auth: `@fastify/jwt` + `@fastify/cookie` (JWT stored in an httpOnly cookie)
- Validation: Zod
- DB: SQLite (`better-sqlite3`)
- Uploads/static: `@fastify/multipart` + `@fastify/static`
- Tests: Vitest + Supertest

**Frontend**

- Next.js 14 (App Router) + React 18
- Styling: Tailwind CSS
- Icons: `lucide-react`
- Notifications: `sonner`
- Form validation: Zod

---

## Architecture (how requests flow)

### Authentication

1. User logs in via `POST /api/auth/login`.
2. Backend sets a `token` cookie (httpOnly).
3. Frontend calls APIs with `credentials: 'include'` so the browser sends the cookie.

The frontend checks the session by calling `GET /api/auth/me`.

### API proxying (important for ports and Docker)

In the browser you’ll often see requests like:

`POST http://localhost:3000/api/whiteboard/save`

That is expected when `NEXT_PUBLIC_API_URL=/api`: the browser is calling the Next dev server, and Next **proxies** `/api/*` to the backend using rewrites defined in `frontend/next.config.mjs`.

- Local (no Docker): `BACKEND_PROXY_TARGET` defaults to `http://127.0.0.1:3001`.
- Docker: `BACKEND_PROXY_TARGET` should be `http://backend:3001` (service DNS name).

The same proxy is used for uploaded images:

- Frontend renders images as `/uploads/<file>`.
- Next rewrites `/uploads/*` to the backend so the browser still stays on port 3000.

---

## Repository structure

```
.
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── data/                 # SQLite DB files (volume in Docker)
│   ├── uploads/              # Uploaded images (volume in Docker)
│   └── src/
│       ├── server.ts         # Production server entry (plugins/routes/env/body limits)
│       ├── app.ts            # Test app factory (in-memory DB)
│       ├── config/
│       │   ├── env.ts        # Zod-validated environment loader
│       │   └── db.ts         # SQLite init + schema creation + getDb()
│       ├── middleware/
│       │   └── auth.ts       # Cookie-based JWT verification + “user exists” guard
│       ├── routes/
│       │   ├── auth.route.ts # /api/auth/* endpoints
│       │   └── whiteboard.route.ts # /api/whiteboard + /api/upload
│       ├── schemas/
│       │   ├── auth.schema.ts
│       │   └── whiteboard.schema.ts
│       └── tests/
│           ├── auth.test.ts
│           └── whiteboard.test.ts
└── frontend/
    ├── Dockerfile
    ├── package.json
    ├── next.config.mjs       # Rewrites /api/* and /uploads/* to backend
    ├── tailwind.config.ts
    ├── tsconfig.json
    └── src/
        ├── app/
        │   ├── layout.tsx    # Root layout + AuthProvider + Sonner Toaster
        │   ├── page.tsx      # Landing page
        │   ├── dashboard/page.tsx # Protected workspace shell
        │   ├── login/page.tsx
        │   ├── register/page.tsx
        │   ├── globals.css
        │   └── utils/validation.tsx # Zod schemas for login/register forms
        ├── components/
        │   └── Whiteboard.tsx # Infinite canvas + upload + state persistence
        └── context/
            └── AuthContext.tsx # Login/register/logout/session checking
```

---

## Backend API

Base URL depends on your setup:

- **Local**: `http://localhost:3001`
- **Via Next proxy** (recommended): `http://localhost:3000` and use `/api/*` paths

### Auth

#### `POST /api/auth/register`

Body:

```json
{ "email": "you@example.com", "password": "123456" }
```

#### `POST /api/auth/login`

Body:

```json
{ "email": "you@example.com", "password": "123456" }
```

Returns `200` and sets an httpOnly `token` cookie.

#### `GET /api/auth/me`

Requires cookie session.

Response:

```json
{ "user": { "id": 1, "email": "you@example.com" } }
```

#### `POST /api/auth/logout`

Clears the cookie.

### Whiteboard

#### `GET /api/whiteboard`

Returns the persisted board state for the current user.

Response:

```json
{ "state": "[]" }
```

#### `POST /api/whiteboard/save`

Persists board state for the current user.

Body:

```json
{ "state": "[...]" }
```

Notes:

- `state` is stored as a JSON string in SQLite.
- Backend enforces `state` max size of 5MB (see `backend/src/schemas/whiteboard.schema.ts`).
- If you delete one or more pictures on the board, you must click **Save** to persist that change. Otherwise, when you reload the page or log out and log back in, the last saved state will be loaded and the pictures may appear again.

### Uploads

#### `POST /api/upload`

Multipart form-data with `file`.

Response:

```json
{ "url": "/uploads/<uuid>.png" }
```

Uploaded files are served from `GET /uploads/*`.

---

## Environment variables

Create a `.env` file at repo root (used by Docker Compose, and you can also export locally).

Recommendation: in most cases it’s wisest to **only fill** `JWT_SECRET` and `COOKIE_SECRET` and **leave everything else as-is** (defaults are already set for local dev and Docker Compose). Only change the other variables if you have a specific reason.

### Backend

- `JWT_SECRET` (required) – secret used to sign JWTs
- `COOKIE_SECRET` (required) – used by `@fastify/cookie`
- `BACKEND_PORT` (optional, default `3001`) – host port mapping in Docker Compose
- `PORT` (optional, default `3001`) – backend listen port (container/internal)
- `HOST` (optional, default `0.0.0.0`)
- `FRONTEND_URL` (optional, default `http://localhost:3000`) – CORS allowlist origin
- `DB_PATH` (optional, default `./backend/data/whiteboard.db` locally / `/app/data/whiteboard.db` in Docker)
- `UPLOAD_DIR` (optional, default `./backend/uploads` locally / `/app/uploads` in Docker)
- `BODY_LIMIT` (optional, default `26214400` bytes = 25MB) – Fastify request body limit
- `NODE_ENV` (`development|production|test`)

### Frontend

- `NEXT_PUBLIC_API_URL` (recommended `/api`) – browser-visible API base
  - `/api` means “use Next rewrites to proxy to the backend”.
  - `http://localhost:3001/api` means “call backend directly” (CORS must be correct).
- `BACKEND_PROXY_TARGET` (used by Next rewrites) – where Next should forward `/api/*` and `/uploads/*`
  - Local: `http://127.0.0.1:3001`
  - Docker: `http://backend:3001`

Minimal `.env` (recommended):

```bash
JWT_SECRET=change-me
COOKIE_SECRET=change-me
```

Full example `.env` (only if you need overrides):

```bash
# Backend
BACKEND_PORT=3001
JWT_SECRET=change-me
COOKIE_SECRET=change-me
FRONTEND_URL=http://localhost:3000

# Frontend (recommended)
NEXT_PUBLIC_API_URL=/api
BACKEND_PROXY_TARGET=http://backend:3001
```

---

## Running the project

### Option A — Docker (recommended)

1. Create `.env` at repo root (see above).
2. Build and start:

```bash
docker compose up --build
```

Open:

- Frontend: `http://localhost:3000`
- Backend health: `http://localhost:3001/health`

Persistent data:

- SQLite: `./backend/data`
- Uploads: `./backend/uploads`

### Option B — Local dev (no Docker)

Requirements: Node.js 20+, npm.

Backend:

```bash
cd backend
npm install
npm run dev
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Defaults:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:3001`

If you keep `NEXT_PUBLIC_API_URL=/api`, the frontend will proxy through Next (same-origin) and you avoid most CORS pain.

---

## Tests

Backend tests use an in-memory SQLite DB and won’t touch your real `./backend/data`.

```bash
cd backend
npm test
```

---

## Troubleshooting

### “Failed to proxy … ECONNREFUSED 127.0.0.1:3001” (Docker)

Inside a container, `127.0.0.1` points to that same container. Use:

- `BACKEND_PROXY_TARGET=http://backend:3001`

Then rebuild the frontend image:

```bash
docker compose up --build
```

### 500 on save with `FOREIGN KEY constraint failed`

This usually happens when your SQLite DB was wiped/reset but the browser still has an old auth cookie.

- Clear site cookies or log out and log in again.

### Large board saves failing

There are two limits:

- Backend `BODY_LIMIT` (Fastify request size)
- Backend schema cap: `state` max 5MB (`backend/src/schemas/whiteboard.schema.ts`)

If you truly need larger saves, adjust both.

---

## Notes / security

- Passwords are hashed with bcrypt.
- JWT cookie is httpOnly (JS can’t read it) and is sent via `credentials: 'include'`.
- Upload endpoints validate extensions and MIME types.
