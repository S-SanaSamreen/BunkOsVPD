# BunkOS

Fuel station operations, shift management, meter readings, inventory, and reconciliation platform.

## Tech Stack

- **Frontend:** Next.js (App Router, TypeScript, Tailwind CSS) — deployed on Vercel
- **Backend:** FastAPI (`backend/`) — deployed on Render
- **Database:** Supabase (PostgreSQL + Auth)
- **Cache:** Redis (`backend/cache.py`, optional via `REDIS_URL`)

## Project Structure

- `src/app/` — Next.js App Router pages (`/attendant`, `/manager`, `/dealer`, `/control`, `/login`, `/qr`)
- `src/features/` — Feature modules (shifts, meter readings, sales, inventory, lubricants, fuel prices, insights, etc.)
- `src/config/navigation.ts` — Role-based sidebar navigation
- `backend/main.py` — FastAPI entry point (`/`, `/health`, and all API routers)
- `backend/routers/` — FastAPI route handlers connected to Supabase
- `backend/cache.py` — Fail-safe Redis caching helper (`cache_get`, `cache_set`, `cache_delete_prefix`)

## Local Development

### 1. Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --port 8000
```

Required environment variables in `backend/.env`:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_ANON_KEY`)
- `REDIS_URL` (optional)

### 2. Frontend (Next.js)

```bash
npm install
npm run dev
```

Required environment variables in `.env.local`:
- `NEXT_PUBLIC_API_URL` (e.g. `http://localhost:8000`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Open [http://localhost:3000](http://localhost:3000) in your browser.
