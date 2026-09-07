# Audiobook Evaluation Platform

A Persian-first audiobook preference collection app built with Next.js, TypeScript, Tailwind CSS and PostgreSQL via Prisma.

## Backend

The app includes a real persistent backend inside Next.js:

- PostgreSQL database
- Prisma ORM
- Participant records with anonymous, long-lived HTTP-only session cookie
- Genres and audiobook samples stored in the database
- Persistent evaluations with rating + free-form comment
- Unique constraint preventing duplicate evaluations for the same participant/sample; resubmission updates the existing evaluation
- Request validation with Zod
- Health endpoint for database connectivity
- Prisma migration and seed script
- Same-origin API routes under `/api`

## Setup

Requirements: Node.js 20+ and PostgreSQL 14+.

1. Copy `.env.example` to `.env` and set `DATABASE_URL`.
2. Install packages:

```bash
npm install
```

3. Generate Prisma Client:

```bash
npm run db:generate
```

4. Apply migrations:

```bash
npm run db:deploy
```

For local development you can use `npm run db:migrate` instead.

5. Seed the initial genres/samples:

```bash
npm run db:seed
```

6. Add your MP3 files to `public/audio/` using the filenames configured in the seed data.
7. Start:

```bash
npm run dev
```

## API

### `POST /api/session`
Creates or retrieves the anonymous participant and sets the HTTP-only participant cookie.

### `GET /api/samples`
Returns active audiobook samples and their genres.

### `GET /api/evaluations`
Returns the current participant's evaluations.

### `POST /api/evaluations`
Body:

```json
{ "sampleId": "...", "rating": 5, "comment": "..." }
```

### `GET /api/health`
Checks application and PostgreSQL connectivity.

## Production notes

For a real deployment, use managed PostgreSQL, HTTPS, secure environment variables, database backups, monitoring, and a proper authentication/participant enrollment strategy if the study requires identifiable accounts. The current anonymous participant cookie is intentionally suitable for an early research prototype where participants do not need accounts.

## Fast local PostgreSQL

If Docker is installed:

```bash
docker compose up -d postgres
cp .env.example .env
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```
