# Audiobook Evaluation

Persian-first (RTL) web app for collecting listening feedback on audiobook samples. Participants sign in with email, hear 6 random samples (one per genre), rate at least 4 of them, and leave comments. Admins manage genres, audio files, and review responses.

Live stack on Vercel: Next.js, Neon PostgreSQL, and Vercel Blob for audio.

## Features

**Participants**

- Register / log in with email and password (HTTP-only session cookie)
<!-- - Forgot password sends a one-hour reset link by email (`RESEND_API_KEY`) -->
- Collects a contact channel (phone, email, Telegram, WhatsApp, or other)
- 6 random samples (one per genre); answering 4 is enough, the other 2 are optional
- Each sample shows author, translator, and narrator when set
- 1–5 star rating and comment; users can edit any sample at any step
- After finishing, «بازگشت به ارزیابی» opens the first sample (`/evaluate?start=0`)

**Admin** (`/admin`)

- Password-protected panel (`ADMIN_PASSWORD`)
- Create, edit, and delete genres and samples
- Dashboard: responses per sample, average rating, samples per genre
- Audio upload: local `public/audio` in development, Vercel Blob in production

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- PostgreSQL via Prisma (`@prisma/adapter-neon` in production)
- Zod for request validation
- Vercel Blob for production audio storage

## Local setup

Requirements: Node.js 20+ and PostgreSQL 14+ (or Docker).

### 1. Environment

Create a `.env` file in the project root:

```bash
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/audiobook_evaluation"
DIRECT_URL="postgresql://postgres:postgres@127.0.0.1:5432/audiobook_evaluation"
ADMIN_PASSWORD="change-me"
APP_URL="http://localhost:3000"
# RESEND_API_KEY="re_..."
# EMAIL_FROM="Audiobook Evaluation <noreply@example.com>"
```

If you use Neon locally, set `DATABASE_URL` to the pooled URL and `DIRECT_URL` to the non-pooled URL.

### 2. Database

With Docker:

```bash
docker compose up -d postgres
```

Then:

```bash
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Admin: [http://localhost:3000/admin](http://localhost:3000/admin).

Seed data includes five Persian genres. Seed sample URLs point at `/audio/sample-1.mp3` … `sample-5.mp3`. Either add those files under `public/audio/`, or ignore the seed samples and upload real audio from the admin panel.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Prisma generate, migrate (remote DB only), then `next build` |
| `npm run start` | Production server |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Create/apply migrations locally |
| `npm run db:deploy` | Apply migrations (`prisma migrate deploy`) |
| `npm run db:seed` | Seed genres and placeholder samples |
| `npm run db:studio` | Prisma Studio |

## Pages

| Path | Who |
| --- | --- |
| `/` | Participant register / login |
| `/evaluate` | Listen and rate assigned samples |
<!-- | `/reset-password` | Set a new password from the email link | -->
| `/complete` | Finished-evaluation screen |
| `/admin/login` | Admin login |
| `/admin` | Admin dashboard |

## Audio storage

- **Local `next dev`:** uploads go to `public/audio/` via `POST /api/admin/audio/local`.
- **Vercel:** the browser uploads directly to Vercel Blob (`POST /api/admin/audio/upload` issues a client token). The sample row stores the blob URL.

Create a Blob store in the Vercel project (Storage → Blob) and connect it to Production (and Development if you test uploads locally against Blob). That sets `BLOB_READ_WRITE_TOKEN`. After `vercel env pull`, `.env.local` should include that token (and `BLOB_STORE_ID` if present).

Private Blob stores need signed playback URLs (handled in `lib/audio.ts`). A public store serves files at the blob URL directly.

Do not write audio into `public/` on Vercel. The serverless filesystem is read-only (`/var/task`).

## Production (Vercel)

1. Set `DATABASE_URL` (Neon pooled) and `DIRECT_URL` (Neon non-pooled).
2. Set `ADMIN_PASSWORD`.
3. Create and connect a Vercel Blob store.
4. Deploy. `npm run build` runs `prisma migrate deploy` when `DATABASE_URL` is not localhost.

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Pooled Postgres URL in production |
| `DIRECT_URL` | Yes for migrate | Non-pooled URL; falls back to `DATABASE_URL` |
| `ADMIN_PASSWORD` | Yes for `/admin` | Admin panel password |
<!-- | `APP_URL` | Recommended in production | Public site URL used in password-reset links | -->
<!-- | `RESEND_API_KEY` | Password reset email | Resend API key | -->
<!-- | `EMAIL_FROM` | Optional | Sender address for reset emails | -->
<!-- | `SMTP_*` | Disabled | Gmail SMTP reset | -->
| `BLOB_READ_WRITE_TOKEN` | Production uploads | Set automatically when a Blob store is connected |
| `BLOB_STORE_ID` | Optional | Used with Vercel OIDC for Blob auth |

Neon also injects `POSTGRES_*` / `DATABASE_URL_UNPOOLED`. `lib/load-db-env.ts` maps those onto `DATABASE_URL` and `DIRECT_URL`.

## API (same-origin)

**Participants**

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create account and session |
| `POST` | `/api/auth/login` | Log in with email |
| `POST` | `/api/auth/logout` | Clear session |
<!-- | `POST` | `/api/auth/forgot-password` | Email a password reset link | -->
<!-- | `POST` | `/api/auth/reset-password` | Set a new password from the token | -->
| `GET` | `/api/auth/hint` | Password hint lookup |
| `GET` | `/api/samples` | Assigned samples for the current user |
| `GET` / `POST` | `/api/evaluations` | Read or submit ratings |
| `GET` | `/api/health` | App + database check |

**Admin** (admin cookie required)

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/admin/login` | Admin session |
| `POST` | `/api/admin/logout` | Clear admin session |
| `GET` | `/api/admin/evaluations` | All responses + stats |
| `GET` / `POST` | `/api/admin/samples` | List / create samples |
| `PATCH` / `DELETE` | `/api/admin/samples/[id]` | Edit / delete a sample |
| `GET` / `POST` | `/api/admin/genres` | List / create genres |
| `PATCH` / `DELETE` | `/api/admin/genres/[id]` | Edit / delete a genre |
| `POST` | `/api/admin/audio/upload` | Vercel Blob client-upload token |
| `POST` | `/api/admin/audio/local` | Local file save (not on Vercel) |
