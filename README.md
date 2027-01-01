<<<<<<< HEAD
# Melodify
Your Music. Your Mood. Your World.

Next.js, TypeScript, Tailwind CSS, PostgreSQL and Drizzle ORM.

## Setup
1. Install Node.js 20.9+ and PostgreSQL.
2. `npm install`
3. `npm run setup` (asks for your PostgreSQL password)
4. `npm run dev`

## Demo accounts (development only)
`demo@melodify.app` and `admin@melodify.app`, password `melodify123`.

## Deployment note
Uploads are saved to `storage/uploads` on local disk. Use a host with a persistent disk, or move uploads to object storage before deploying to Vercel.

Demo audio and artwork are generated placeholders.
=======
![Melodify](public/images/brand/hero.jpg)

# Melodify

**Your Music. Your Mood. Your World.**

Melodify is a production-quality, full-stack music streaming platform inspired by the layout of modern streaming
services, with its own original branding, catalog and artwork. Everything in the app is backed by a real PostgreSQL
database: real accounts with sessions, a real catalog, real playlist mutations, real play logging and a real
administrator console. Music playback uses the HTML5 Audio API with one shared audio element driven by a Zustand store.

> **Repository:** `melodify-music-platform`
> **Stack used in this build:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · PostgreSQL ·
> Drizzle ORM · Zustand · TanStack Query · React Hook Form + Zod · Lucide · Framer Motion-ready animations

---

## Why this stack instead of Supabase?

The brief asked for Supabase (Postgres + Auth + Storage). This deployment runs in an environment that provides a
**managed PostgreSQL instance and Node.js, but no Supabase project**, so the backend was implemented against the same
principles without faking anything:

| Supabase service | Implementation here |
| --- | --- |
| Supabase Postgres | PostgreSQL with Drizzle ORM; `supabase/migrations/0001_init.sql` contains the full schema + RLS policies for Supabase |
| Supabase Auth | Real session auth: `scrypt` password hashing, SHA-256-hashed session tokens in an HttpOnly cookie, single-use expiring email-verification & password-reset tokens, Google OAuth 2.0 authorization-code flow |
| Supabase Storage | Validated multipart uploads (`/api/upload`) written to `storage/uploads`, streamed through `/api/files/[folder]/[name]` with byte-range support |
| Supabase RLS | All authorization is enforced server-side in route handlers (`requireApiUser`, `requireApiAdmin`) **and** the Postgres policies are shipped for Supabase deployments |

Moving to Supabase is a configuration change, not a rewrite — see [Deploying to Supabase](#deploying-to-supabase).

---

## Features

### Listening
- **Real player** — play/pause, next/previous, seek, volume, mute, shuffle, repeat (off / all / one), queue management.
- Single shared `<audio>` instance so playback survives navigation; volume, shuffle, repeat and the queue persist in
  `localStorage`. Loading, blocked-playback and invalid-file errors are surfaced in the player UI.
- **Queue sidebar** — now playing + up next, jump to any queued track, remove items, clear the queue.
- **Auto play logging** — each play writes to `listening_history`, refreshes `recently_played` and increments the
  track's play counter.

### Discovery
- Personalized home page: greeting, jump-back-in row, trending tracks, featured playlists, popular albums, made-for-you
  recommendations, popular artists, new releases and browse categories.
- **Search** with debounced suggestions, search history (stored per account, clearable), result filters
  (everything / songs / albums / artists / playlists) and category landing pages.
- **Artist pages** — artwork, biography, monthly listeners, followers, top tracks, albums, singles/EPs, follow & play.
- **Album pages** — cover, year, genre, track listing, total duration, play all, save album.

### Library
- Liked songs, saved albums, followed artists, created playlists, recently played and raw listening history.
- **Playlists** — create, edit, delete, upload artwork, add/remove tracks, reorder tracks, public/private, like,
  share link.
- Profile data (name, avatar, bio) and preferences live in the database.

### Administration
- Separate `/admin` console behind a server-side role check (never a UI-only check).
- **Overview** — user/track/album/artist/playlist totals, total plays, daily listening chart, recent listens, newest
  members, most played tracks.
- **Tracks** — upload audio + artwork, assign artist/album/genre, duration detection, publish/unpublish, edit, delete.
- **Albums** — create, edit, cover upload, release type/year, delete (tracks are preserved as singles).
- **Artists** — create, edit, image upload, biography, genre, monthly listeners, delete.
- **Users** — directory with search, plan usage, suspend/reactivate (revokes sessions), promote/demote admins.
  Self-modification is blocked and admins must be demoted before they can be suspended.
- **Upload center** — audio and image uploads with extension, MIME and size validation plus real upload progress.

### Authentication
- Registration (React Hook Form + Zod), login, logout, email verification with single-use tokens,
  forgot password / password reset (invalidates all sessions), Google OAuth entry point, protected routes,
  persistent sessions, and account suspension handling.

---

## Demo accounts

Seeded automatically by `npm run db:seed`:

| Role | Email | Password |
| --- | --- | --- |
| Listener | `demo@melodify.app` | `melodify123` |
| Administrator | `admin@melodify.app` | `melodify123` |

The login screen also has one-click buttons for both accounts.

---

## Demo catalog

The catalog is entirely original and royalty-free:

- **6 artists · 6 albums · 18 tracks**, all seeded into PostgreSQL.
- **Audio** is procedurally synthesized by `scripts/generate-audio.mjs` (pads, bass, arpeggios, drums; 18 unique
  arrangements written as 16-bit PCM WAV). No third-party or copyrighted music is distributed.
- **Artwork** (`public/images/covers`, `public/images/artists`, `public/images/brand`) was generated for this project.
- Four editorial playlists are seeded by the admin account, and the demo listener has likes, follows and history
  pre-populated.

---

## Getting started

```bash
git clone https://github.com/<you>/melodify-music-platform.git
cd melodify-music-platform
npm install
cp .env.example .env          # set DATABASE_URL (and optionally email / Google OAuth)
npm run db:push               # create the schema in PostgreSQL
npm run db:seed               # insert the demo catalog + demo accounts
npm run audio                 # only needed if public/audio is missing (regenerates the demo WAVs)
npm run dev                   # http://localhost:3000
```

Production:

```bash
npm run build
npm run start
```

Useful scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm run start` | Production build & server |
| `npm run lint` | ESLint (`next/core-web-vitals`) |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:push` | Push the Drizzle schema to PostgreSQL |
| `npm run db:seed` | Seed catalog, playlists and demo accounts (idempotent) |
| `npm run audio` | Regenerate the original demo audio |
| `npm run smoke` | End-to-end API/page smoke test against a running server |

---

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | PostgreSQL connection string. |
| `NEXT_PUBLIC_APP_URL` | ➖ | Public origin used in emails and OAuth redirects (e.g. `https://melodify.vercel.app`). Defaults to `http://localhost:3000`. |
| `RESEND_API_KEY` | ➖ | Enables transactional email delivery (verification + reset links) via Resend. |
| `EMAIL_FROM` | ➖ | From-address for outgoing email, e.g. `Melodify <no-reply@melodify.app>`. |
| `GOOGLE_CLIENT_ID` | ➖ | Enables “Continue with Google”. |
| `GOOGLE_CLIENT_SECRET` | ➖ | Enables “Continue with Google”. |

**Email behaviour:** if email is not configured, Melodify does **not** pretend an email was sent. It logs the message
server-side and shows the single-use verification/reset link directly to the person who triggered it, clearly labelled.

**Google OAuth setup:** create an OAuth 2.0 Client ID in Google Cloud Console and add the authorised redirect URI
`<NEXT_PUBLIC_APP_URL>/api/oauth/google/callback`.

---

## Architecture

```
melodify/
├── public/
│   ├── audio/                     # generated demo tracks (WAV)
│   └── images/                    # covers, artist art, brand imagery
├── scripts/
│   ├── generate-audio.mjs         # procedural demo music renderer
│   └── smoke-test.mjs             # end-to-end verification
├── src/
│   ├── app/
│   │   ├── (auth)/                # login, register, forgot/reset password, verify email
│   │   ├── (main)/                # home, search, library, liked, album, artist, playlist, genre
│   │   ├── admin/                 # overview, tracks, albums, artists, users, uploads
│   │   ├── api/                   # auth, oauth, tracks, albums, artists, playlists, likes,
│   │   │                          # follows, history, search, admin, upload, files, health
│   │   ├── globals.css            # Tailwind v4 theme (brand tokens, player sliders)
│   │   ├── layout.tsx             # root layout + providers
│   │   └── not-found.tsx
│   ├── components/
│   │   ├── admin/                 # nav, managers, upload field/center
│   │   ├── auth/                  # authentication forms
│   │   ├── layout/                # app shell, sidebar, topbar, mobile nav
│   │   ├── music/                 # cards, track list, like/follow/play buttons, cover art
│   │   ├── player/                # audio engine, player bar, queue panel
│   │   ├── playlist/              # playlist dialogs + view
│   │   └── ui/                    # design-system primitives
│   ├── db/
│   │   ├── index.ts               # pooled Drizzle client
│   │   ├── schema.ts              # 16 tables, enums, indexes, constraints
│   │   ├── seed.ts                # idempotent seeder (also runs lazily on a fresh DB)
│   │   └── seed-data.ts           # demo catalog definition
│   ├── hooks/                     # useDebounce
│   ├── lib/                       # auth, http helpers, validators, mail, utils
│   ├── services/                  # catalog, library, admin data access
│   ├── store/                     # Zustand player store
│   ├── constants/                 # genres, limits, cookie + upload config
│   └── types/                     # shared DTOs
└── supabase/
    └── migrations/0001_init.sql   # equivalent PostgreSQL schema + RLS policies
```

### Data model

`profiles`, `user_roles`, `sessions`, `auth_tokens`, `artists`, `albums`, `tracks`, `playlists`, `playlist_tracks`,
`liked_songs`, `liked_albums`, `liked_playlists`, `followed_artists`, `recently_played`, `listening_history`,
`search_history`.

Everything uses UUID primary keys, foreign keys with explicit delete behaviour, unique constraints (emails, slugs,
composite library keys) and indexes on the columns used for lookups and sorting (`tracks.genre`, `tracks.is_published`,
`albums.artist_id`, `playlist_tracks (playlist_id, position)`, `recently_played (user_id, played_at)`, …).
See `src/db/schema.ts` and `supabase/migrations/0001_init.sql`.

### Security model

- Passwords hashed with `scrypt` + per-user salt; verification uses `timingSafeEqual`.
- Session tokens are random 32-byte values; only their SHA-256 hash is stored. Cookies are `HttpOnly`, `SameSite=Lax`,
  `Secure` in production.
- Every mutating API route authorizes server-side: `requireApiUser()` for members, `requireApiAdmin()` for catalog and
  user management. Ownership is checked for playlist updates (owners + admins only).
- All request bodies are validated with Zod before touching the database; uploads are validated by extension, MIME type
  and size on the server.
- Password resets revoke all sessions; suspending a member revokes their sessions immediately.
- No secrets are exposed to the client bundle — only `NEXT_PUBLIC_*` variables reach the browser.
- Errors are normalized (`handleRouteError`) so internal details never leak to clients.

---

## Testing

```bash
npm run build && npm run start     # or: npm run dev
node scripts/smoke-test.mjs        # 55 end-to-end assertions
```

The smoke test verifies health, guest redirects, login/logout, page rendering, catalog queries, like/follow/history
toggles, the full playlist lifecycle (create → add → reorder → edit → remove → delete), cross-account authorization
boundaries, admin catalog management, upload validation and streaming, registration + email verification + password
reset, search + suggestions + history, and that seeded demo audio is served.

---

## Deployment

### Vercel + managed PostgreSQL

1. Push the repository to GitHub.
2. Import it in Vercel (framework preset: **Next.js**).
3. Set the environment variables from the table above (`DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, optionally email/OAuth).
4. Deploy, then run the schema + seed once against the production database:

   ```bash
   DATABASE_URL="<production url>" npm run db:push
   DATABASE_URL="<production url>" npm run db:seed
   ```

5. Add `<your-domain>/api/oauth/google/callback` to the Google OAuth client if you enabled Google sign-in.

> **Storage note:** `/api/upload` writes to the local filesystem (`storage/uploads`). Serverless filesystems are
> ephemeral, so for a Vercel deployment point that route at object storage (S3, Vercel Blob, Supabase Storage). It is
> the single place that needs to change; the rest of the app only consumes the returned URL.

### Deploying to Supabase

1. Create a Supabase project and copy its Postgres connection string into `DATABASE_URL`.
2. Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor. It creates the schema, indexes, the
   `is_admin()` helper and Row Level Security policies (public read of published catalog rows, member-scoped library
   writes, admin-only catalog writes, service-role-only session tables).
3. Create a public storage bucket (or keep the existing upload route) and run `npm run db:seed`.
4. Optional: swap the custom session layer for Supabase Auth — the `profiles`/`user_roles` tables and `is_admin()` are
   already shaped for `auth.uid()`-based policies.

---

## Roadmap

- Realtime queue/collaborative playlists (Supabase Realtime channels).
- Lyrics, gapless playback and crossfade.
- Object storage adapter for uploads.
- Social feed for followed artists.

---

## License

[MIT](LICENSE) © Melodify contributors. Demo audio is original procedural music generated by this repository; artwork
was created for this project. Artist and album names are fictional.
>>>>>>> f54242eb078b69febe18c8c16c2cf64c7405b954
