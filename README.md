# Store Ratings Platform

A full-stack implementation of the FullStack Intern Coding Challenge.

## Stack
- Backend: Node.js + Express
- Database: PostgreSQL
- Frontend: React + Vite
- Authentication: JWT + bcrypt
- Database access: `pg`

## Features
- One login flow with role-based access (`ADMIN`, `USER`, `OWNER`)
- Public user registration
- Admin dashboard counts, store/user management, filters and sorting
- Normal user store search, overall ratings, own rating create/update
- Store owner dashboard with average rating and rating contributors
- Password change
- Server-side validation and role authorization
- PostgreSQL schema, seed script and Docker Compose

## Quick start (Docker)
1. Install Docker Desktop.
2. In this folder run:
   ```bash
   docker compose up --build
   ```
3. Open http://localhost:5173

The API is available at http://localhost:4000/api.

### Demo accounts
The database is seeded on first startup:
- Admin: `admin@example.com` / `Admin@123`
- Store owner: `owner@example.com` / `Owner@123`
- Normal user: `user@example.com` / `User@123`

Change these credentials before using this outside a local demo.

## Run without Docker
### 1. Database
Create a PostgreSQL database named `store_ratings`, then run:
```bash
psql -d store_ratings -f database/schema.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

### 3. Frontend
In another terminal:
```bash
cd frontend
npm install
npm run dev
```
Vite proxies `/api` to `http://localhost:4000`.

## Environment
See `backend/.env.example`. Use a long, random `JWT_SECRET` in real deployments.

## API overview
- `POST /api/auth/register` — public normal-user registration
- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/auth/password`
- `GET /api/stores` — role-aware store list
- `POST /api/ratings` — create or update current user's rating
- `GET /api/admin/stats` — admin only
- `GET/POST /api/admin/stores` — admin only
- `GET/POST /api/admin/users` — admin only
- `GET /api/admin/users/:id` — admin only
- `GET /api/owner/dashboard` — store owner only

Ratings are constrained to integer values from 1 through 5. Each user can have at most one rating per store; submitting again updates it.

## Notes
This is a complete runnable challenge starter, not a production deployment blueprint. Before production, add HTTPS, rate limiting, request logging, CSRF strategy appropriate to your auth transport, email verification, password reset, migrations, automated tests, and hardened secrets.
