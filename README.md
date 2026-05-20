# Whiteboard Application

A full‑stack whiteboard with authentication, image upload, and persistent canvas state. The frontend is a Next.js app, and the backend is a Fastify API backed by SQLite.

## Project structure

```
.
├── backend/                 # Fastify API (SQLite, auth, whiteboard routes)
│   ├── src/
│   ├── Dockerfile
│   └── data/                # SQLite database (created at runtime)
├── frontend/                # Next.js (App Router) UI
│   ├── src/
│   └── Dockerfile
├── docker-compose.yml
└── .env                     # Single root environment file
```

## Requirements

- Node.js 20+
- npm
- Docker + Docker Compose (optional, for containerized setup)

## Environment variables (.env at repo root)

Create a `.env` file in the repository root:

```
# Backend
BACKEND_PORT=3001
JWT_SECRET=change-me
COOKIE_SECRET=change-me
FRONTEND_URL=http://localhost:3000
DB_PATH=./backend/data/whiteboard.db
UPLOAD_DIR=./backend/uploads

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
```

Notes:
- `NEXT_PUBLIC_API_URL` must point to the backend base URL used by the browser.
- In Docker, the compose file passes `NEXT_PUBLIC_API_URL` as a build arg.

## Local development (no Docker)

1. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`

2. Start the backend:
   - `cd backend && npm run dev`

3. Start the frontend:
   - `cd frontend && npm run dev`

Frontend runs on `http://localhost:3000`, backend on `http://localhost:3001`.

## Docker setup

Build and start both services using the root `.env`:

```
docker compose up --build
```

Services:
- `whiteboard-backend` → port `3001`
- `whiteboard-frontend` → port `3000`

Persistent data:
- `./backend/data` is mounted for SQLite
- `./backend/uploads` stores uploaded images

## Backend API (summary)

Base URL: `http://localhost:3001`

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout`
- `GET /api/whiteboard`
- `POST /api/whiteboard/save`
- `POST /api/upload`

## Scripts

**Backend**
- `npm run dev` – dev server
- `npm run build` – build TypeScript
- `npm run start` – run built server
- `npm run test` – run tests

**Frontend**
- `npm run dev` – Next.js dev server
- `npm run build` – production build
- `npm run start` – start production server
- `npm run lint` – lint
