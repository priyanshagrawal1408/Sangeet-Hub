# Sangeet Hub

Sangeet Hub is a full-stack, private movie streaming application built with React, TypeScript, Vite, Tailwind CSS, Express, and PostgreSQL/Prisma.

## Project structure

```text
frontend/
  src/
    components/       Reusable navbar, cards, rows
    context/          Authentication state
    pages/            Public, player, and organizer screens
    services/         Axios API client
    types.ts
backend/
  prisma/
    schema.prisma
    migrations/
  src/
    app.ts            Express API and routes
    middleware.ts     Auth, RBAC, CSRF
    store.ts          Development repository and demo seed data
    seed.ts           Account and demo seed entry point
    app.test.ts       Guest RBAC tests
  uploads/            Local development media
```

## Local setup

Prerequisites: Node.js 20+, npm, and PostgreSQL.

```powershell
cd frontend
npm install
npm run dev

cd ../backend
npm install
copy .env.example .env
npm run seed
npm run dev
```

Open `http://localhost:5173`. The development API runs at `http://localhost:4000`.

Without `DATABASE_URL`, the backend uses an isolated in-memory development store and local disk uploads. It is suitable for UI development and tests, not persistence or production. For persistence, create PostgreSQL and set `DATABASE_URL`, then run:

```powershell
npx prisma migrate deploy
npx prisma generate
npm run seed
```

Hosted PostgreSQL options include Neon, Supabase, or Railway.

## Accounts

Set `SEED_ORGANIZER_USERNAME` and `SEED_GUEST_USERNAME` before running `npm run seed`. Defaults are `Org10067.ssp` and `Gue10067ts`; usernames are matched case-insensitively. Username-only sign-in does not verify identity: anyone who knows the organizer username can manage content. Do not use this mode for a private or production library.

## Environment

Backend variables are documented in `backend/.env.example`; frontend variables are in `frontend/.env.example`.

## Storage

The default adapter writes uploads to `backend/uploads/` and serves files at `/api/storage/:key`, including HTTP Range responses for seeking. Replace it with R2 or Supabase by setting `STORAGE_PROVIDER`, bucket, endpoint, credentials, and public base URL. The storage abstraction is designed for signed or direct media delivery in production.

## Security

- Username-only sign-in with short-lived bearer access tokens. This does not securely authenticate identity.
- HttpOnly refresh cookies with server-side session revocation
- Refresh rotation and reuse detection
- CSRF double-submit/custom-header protection
- IP and username login rate limits
- Organizer-only APIs protected independently of frontend routes
- Helmet, CORS allowlist, Zod-ready validation patterns, bcrypt password hashing

## Testing

```powershell
cd backend
npm test
npm run build
cd ../frontend
npm run build
```

## Deployment

- Frontend: Vercel or Netlify; set `VITE_API_URL`.
- Backend: Render, Railway, or a VPS; set all backend environment variables.
- Database: managed PostgreSQL.
- Media: Cloudflare R2 or Supabase Storage.
- Production cookies require HTTPS, `Secure`, `HttpOnly`, and an appropriate `SameSite` setting.
- Set `CORS_ORIGIN` to the exact frontend origin and `COOKIE_DOMAIN` to the production parent domain.
- On Vercel, set seed usernames in the backend project's Environment Variables, then redeploy. Username-only access is not suitable for protecting a private organizer dashboard.

## Completed feature checklist

- [x] React/Vite/Tailwind monorepo UI
- [x] Express API, RBAC, sessions, cookies, CSRF, and login
- [x] Prisma PostgreSQL schema and migration
- [x] Development seed and demo media
- [x] Browse, search, details, hover/mobile preview
- [x] Custom player controls, HLS support, progress saving
- [x] My List, watch history, and Continue Watching
- [x] Organizer overview, movie/category/guest administration
- [x] Local uploads with progress and HTTP Range serving
- [x] Responsive cinematic UI, skeleton/error states
- [x] Guest 403 RBAC tests

## Known limitations and pending external items

- Cloud R2/Supabase adapters and real HLS transcoding require provider credentials.
- Production database persistence should use Prisma migration with a real `DATABASE_URL`.
- Vercel's serverless local `/tmp` storage and the current in-memory movie catalog are temporary; add persistent PostgreSQL and object storage before relying on uploaded media or catalog edits between invocations.
- Demo videos and images are externally hosted development examples, not licensed final catalog content.
- Password reset UI for organizers can be completed through the Settings API; guest password reset is supported through the guest update API.
- A production domain and HTTPS certificate are required for Secure cookies.
