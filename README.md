# WedFlix

WedFlix is a full-stack, private movie streaming application built with React, TypeScript, Vite, Tailwind CSS, Express, and PostgreSQL/Prisma.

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

Local development writes uploads to `backend/uploads/` and serves files at `/api/storage/:key`, including HTTP Range responses for seeking. The production backend uses the connected Vercel Blob store for persistent media. The browser uploads media directly to Blob, avoiding Vercel Functions' request-size limit; the backend returns durable Blob URLs and deletes those objects when their movie is deleted.

The production movie/category catalog is stored as a JSON snapshot in the same Blob store and is reloaded from storage before API requests, so catalog changes survive serverless cold starts. Blob storage is public: uploaded media and catalog metadata can be accessed by URL. Vercel Blob usage may incur charges according to the account plan and traffic. For high-concurrency editing or private media, use a transactional database and private object storage.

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

- Frontend and backend are deployed as separate Vercel projects; set frontend `VITE_API_URL` to the backend origin and backend `CORS_ORIGIN` to the exact frontend origin.
- Connect a Vercel Blob store to the backend project for `BLOB_READ_WRITE_TOKEN`. The production media upload and catalog persistence depend on this variable.
- Set the organizer username in the backend project's Environment Variables, then redeploy after changing environment variables.
- Production cookies require HTTPS, `Secure`, `HttpOnly`, and an appropriate `SameSite` setting.
- Username-only access is not suitable for protecting a private organizer dashboard; anyone who knows the organizer username can administer content.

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

- The Vercel Blob catalog snapshot is persistent but not a substitute for transactional PostgreSQL under concurrent organizer edits; a managed database is recommended as usage grows.
- Real HLS transcoding requires a separate media-processing service.
- Demo videos and images are externally hosted development examples, not licensed final catalog content.
- Password reset UI for organizers can be completed through the Settings API; guest password reset is supported through the guest update API.
- A production domain and HTTPS certificate are required for Secure cookies.
