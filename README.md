# Audiobook Evaluation

Persian-first (RTL) research app for discovering a listener’s preferred audiobook voice. Participants sign in with a username, rate stage-1 samples, then complete a short personalized stage-2 pass that scores tone, pace, energy, mood, and music. The app maps preferences to a voice character and related book suggestions.

Live stack on Vercel: Next.js, Neon PostgreSQL, and Vercel Blob for audio and images.

## Screenshots

| Characters | Narrators |
| --- | --- |
| ![Characters](public/screenshots/characters.png) | ![Narrators](public/screenshots/narrators.png) |

| Recommendations | Comments preview |
| --- | --- |
| ![Recommendations](public/screenshots/recommendations.png) | ![Comments preview](public/screenshots/commentsPreview.png) |

| Audio samples | Admin analytics |
| --- | --- |
| ![Audio samples](public/screenshots/audio-samples.png) | ![Admin analytics](public/screenshots/admin-analytics.png) |


## Theme

Soft light UI with indigo primary actions, coral accents, and gold star ratings. Layout is RTL; body type is Vazirmatn (fallback Tahoma).

| Token | Value | Use |
| --- | --- | --- |
| Indigo | `#3949AB` | Primary actions, links, focus |
| Coral | `#FF6B5E` | Accents and highlights |
| Background | `#F7F8FA` | Page background |
| Text | `#1F2937` | Body copy |
| Muted | `#6B7280` | Secondary labels |
| Star | `#F5B942` | Rating stars |

CSS variables live in `app/globals.css` (`--indigo`, `--coral`, `--bg`, `--text`, `--muted`, `--star`). Soft elevation uses `.soft-shadow` (`0 12px 40px rgba(31,41,55,.08)`).

## Features

**Participants**

- Landing at `/` explains the study; register / log in at `/login` with username and password (HTTP-only session cookie)
- Contact channel on signup (phone, email, Telegram, WhatsApp, or other)
- Password recovery via username + matching contact value (email reset links are disabled)
- One-time demographics setup before evaluation (age, audiobooks listened, favorite genre, gender)
- **Stage 1** (`/evaluate`): up to 6 random stage-1 samples (one per genre when available); answering 4 is enough, the other 2 are optional
- Each sample can show author, translator, and narrator when set; 1–5 star rating, text comment, and optional voice note
- Users can edit any sample at any step; after finishing, «بازگشت به ارزیابی» opens the first sample (`/evaluate?start=0`)
- **Stage 2** (`/evaluate/stage-2`): 2 personalized stage-2 samples with aspect sliders; result is a voice character plus preference summary
- Public galleries: `/characters` (voice personalities) and `/recommendations` (suggested titles)

**Admin** (`/admin`)

- Password-protected panel (`ADMIN_PASSWORD`)
- Dashboard: submissions, average ratings, samples per genre; participants list and export
- Create, edit, and delete genres and samples (stage 1 or stage 2)
- Narrators: name, portrait image, and voice sample
- Audio / image upload: local `public/` in development, Vercel Blob in production

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- PostgreSQL via Prisma (`@prisma/adapter-neon` in production)
- Zod for request validation
- Vercel Blob for production media storage

## Local setup

Requirements: Node.js 20+ and PostgreSQL 14+ (or Docker).

### 1. Environment

Create a `.env` file in the project root:

```bash
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/audiobook_evaluation"
DIRECT_URL="postgresql://postgres:postgres@127.0.0.1:5432/audiobook_evaluation"
ADMIN_PASSWORD="change-me"
APP_URL="http://localhost:3000"
# Optional: open /evaluate/stage-2 without login (ignored / forced off in production)
STAGE2_DEV_PREVIEW=true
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

Seed data includes five Persian genres and placeholder stage-1 samples. Seed sample URLs point at `/audio/sample-1.mp3` … `sample-5.mp3`. Either add those files under `public/audio/`, or ignore the seed samples and upload real audio from the admin panel. Add stage-2 samples (and narrators) from admin when you are ready to run the personalized pass.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run build` | Prisma generate, migrate (remote DB only), then `next build` |
| `npm run start` | Production server |
| `npm run db:generate` | Generate Prisma Client |
| `npm run db:migrate` | Create/apply migrations locally |
| `npm run db:deploy` | Apply migrations (`prisma migrate deploy`) |
| `npm run db:seed` | Seed genres and placeholder stage-1 samples |
| `npm run db:studio` | Prisma Studio |

## Pages

| Path | Who |
| --- | --- |
| `/` | Study intro / landing |
| `/login` | Participant register / login / password change |
| `/evaluate` | Stage 1: listen and rate assigned samples |
| `/evaluate/stage-2` | Stage 2: personalized samples + voice character |
| `/complete` | Finished-evaluation screen |
| `/characters` | Voice personality gallery |
| `/recommendations` | Book suggestions by character |
| `/admin/login` | Admin login |
| `/admin` | Submissions dashboard (`?tab=users` for participants) |
| `/admin/samples` | Sample library |
| `/admin/genres` | Genres |
| `/admin/narrators` | Narrators |

## Audio and image storage

- **Local `next dev`:** audio → `public/audio/` via `POST /api/admin/audio/local`; images → `public/` via `POST /api/admin/images/local`. Participant voice notes use the same local/Blob helpers.
- **Vercel:** the browser uploads directly to Vercel Blob (`POST /api/admin/audio/upload` and `POST /api/admin/images/upload` issue client tokens). Rows store the blob URL.

Create a Blob store in the Vercel project (Storage → Blob) and connect it to Production (and Development if you test uploads locally against Blob). That sets `BLOB_READ_WRITE_TOKEN`. After `vercel env pull`, `.env.local` should include that token (and `BLOB_STORE_ID` if present).

Private Blob stores need signed playback URLs (handled in `lib/audio.ts` and `lib/image.ts`). A public store serves files at the blob URL directly.

Do not write media into `public/` on Vercel. The serverless filesystem is read-only (`/var/task`).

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
| `APP_URL` | Optional | Public site URL (reserved for email flows if re-enabled) |
| `BLOB_READ_WRITE_TOKEN` | Production uploads | Set automatically when a Blob store is connected |
| `BLOB_STORE_ID` | Optional | Used with Vercel OIDC for Blob auth |

Neon also injects `POSTGRES_*` / `DATABASE_URL_UNPOOLED`. `lib/load-db-env.ts` maps those onto `DATABASE_URL` and `DIRECT_URL`.

## API (same-origin)

**Participants**

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create account and session |
| `POST` | `/api/auth/login` | Log in with username |
| `POST` | `/api/auth/logout` | Clear session |
| `POST` | `/api/auth/forgot-password` | Reset password with username + contact |
| `POST` | `/api/auth/profile` | Save demographics |
| `GET` | `/api/auth/hint` | Password hint lookup |
| `GET` | `/api/session` | Current participant session |
| `GET` | `/api/samples` | Assigned stage-1 samples |
| `GET` / `POST` | `/api/evaluations` | Read or submit stage-1 ratings |
| `POST` | `/api/evaluations/voice` | Upload a voice-note recording |
| `GET` / `POST` | `/api/stage2` | Stage-2 samples, ratings, and character result |
| `GET` | `/api/genres` | Public genre list (profile setup) |
| `GET` | `/api/health` | App + database check |

**Admin** (admin cookie required)

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/admin/login` | Admin session |
| `POST` | `/api/admin/logout` | Clear admin session |
| `GET` | `/api/admin/evaluations` | All responses + stats |
| `GET` | `/api/admin/participants` | Participant list |
| `DELETE` | `/api/admin/participants/[id]` | Delete a participant |
| `GET` / `POST` | `/api/admin/samples` | List / create samples |
| `PATCH` / `DELETE` | `/api/admin/samples/[id]` | Edit / delete a sample |
| `GET` / `POST` | `/api/admin/genres` | List / create genres |
| `PATCH` / `DELETE` | `/api/admin/genres/[id]` | Edit / delete a genre |
| `GET` / `POST` | `/api/admin/narrators` | List / create narrators |
| `PATCH` / `DELETE` | `/api/admin/narrators/[id]` | Edit / delete a narrator |
| `POST` | `/api/admin/audio/upload` | Vercel Blob client-upload token (audio) |
| `POST` | `/api/admin/audio/local` | Local audio save (not on Vercel) |
| `POST` | `/api/admin/images/upload` | Vercel Blob client-upload token (images) |
| `POST` | `/api/admin/images/local` | Local image save (not on Vercel) |
