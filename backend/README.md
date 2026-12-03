# BUNKOS VPD — Independent FastAPI Backend

Independent Python FastAPI backend for the BunkOS VPD multi-tenant petroleum station ERP, designed to pair with the Next.js 16 + React 19 + TypeScript frontend (`../src`) and Supabase PostgreSQL.

## Project Structure

```text
backend/
├── app/
│   ├── main.py               # FastAPI app factory, CORS, OpenAPI/Swagger (/docs, /redoc)
│   ├── core/                 # Config, SQLAlchemy 2.x DB, Supabase SDK, JWT verification, exceptions
│   ├── permissions/          # Role & permission RBAC dependencies matching src/lib/permissions
│   ├── middleware/           # Request context & structured logging
│   ├── models/               # SQLAlchemy 2.x ORM models (multi-tenant + existing Supabase tables)
│   ├── schemas/              # Pydantic v2 schemas matching src/types/*.ts 1:1 (camelCase JSON)
│   ├── repositories/         # Tenant- & station-scoped data access + DB transactions
│   ├── services/             # Business logic, state machines, calculations
│   ├── api/v1/               # Versioned API router & tagged endpoint modules
│   └── utils/                # Date helpers, pagination, rounding
├── migrations/               # Alembic migrations + Supabase RLS policies
├── tests/                    # Pytest suite (auth, RBAC, tenant isolation, workflows, contracts)
├── requirements.txt
├── .env.example
└── README.md
```

## Local Setup

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Fill in SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_JWT_SECRET, and SUPABASE_DB_URL
```

### Run Migrations & Inspect Database
```powershell
alembic upgrade head
```

### Run Development Server
```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`
- Health Check: `http://localhost:8000/api/v1/health`

### Run Automated Tests
```powershell
pytest -v
```

## Render Production Deployment

- **Root Directory**: `backend`
- **Build Command**: `pip install -r requirements.txt`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Frontend Env (`Vercel`)**: Set `NEXT_PUBLIC_API_BASE_URL=https://<your-render-service>.onrender.com/api/v1`
- **Backend Env (`Render`)**: Set `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_DB_URL`.
