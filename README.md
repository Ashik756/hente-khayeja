# Hente Khayeja

Location-based event discovery web app built with Next.js App Router, Material UI, and MongoDB.

## Tech Stack

- Next.js 16 (App Router)
- React 19
- Material UI
- MongoDB (native driver)
- Zod validation
- JWT session cookie (`jose`)

## Core Features

- Email/password auth (`register`, `login`, `logout`, `me`)
- Role-based access (`user`, `admin`)
- Event create/list/details/update/delete APIs
- Admin moderation (`approve` / `reject` with reason)
- Public filtering + sorting for events
- One user one vote per approved event (`true` / `fake`)
- User dashboard (`/dashboard`)
- Admin panel (`/admin`) + analytics API
- Event details map + JSON-LD schema
- SEO basics: `sitemap.xml`, `robots.txt`

## Environment Variables

Create `.env.local` from `.env.example`:

```bash
cp .env.example .env.local
```

Required keys:

- `MONGODB_URI`
- `MONGODB_DB_NAME`
- `JWT_SECRET` (minimum 32 chars)
- `NEXT_PUBLIC_APP_URL`

## Install & Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Main Routes

- `/` public homepage with filters
- `/login`
- `/register`
- `/events/new`
- `/events/[id]`
- `/dashboard`

## Main API Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/events`
- `POST /api/events`
- `GET /api/events/:id`
- `PUT /api/events/:id`
- `DELETE /api/events/:id`
- `POST /api/votes`
- `GET /api/admin/events`
- `PATCH /api/admin/events/:id/status`
- `GET /api/admin/analytics`

## Quick Manual Test Flow

1. Register a user.
2. Login.
3. Create an event from `/events/new`.
4. Make user admin in MongoDB (`users.role = "admin"`).
5. Open `/dashboard` (admin mode) and approve the event.
6. Open event details and submit vote.
7. Check `/dashboard` for own events.

## Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
