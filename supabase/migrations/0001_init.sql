-- ===========================================================================
-- Melodify — initial schema (PostgreSQL / Supabase compatible)
--
-- Mirrors src/db/schema.ts. Includes UUID primary keys, foreign keys, unique
-- constraints, indexes, an `is_admin()` helper and Row Level Security policies
-- for Supabase deployments (auth.uid() based).
--
-- For the Node/Drizzle deployment use `npm run db:push` instead; both produce
-- the same structure.
-- ===========================================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------- enums --
do $$ begin
  create type app_role as enum ('user', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type album_type as enum ('album', 'single', 'ep');
exception when duplicate_object then null; end $$;

do $$ begin
  create type auth_token_type as enum ('email_verification', 'password_reset');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- identity --
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  password_hash text,
  display_name text not null,
  avatar_url text,
  bio text,
  provider text not null default 'credentials',
  email_verified boolean not null default false,
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists profiles_email_unique on profiles (email);

create table if not exists user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  role app_role not null default 'user',
  created_at timestamptz not null default now()
);
create unique index if not exists user_roles_user_id_unique on user_roles (user_id);

create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create unique index if not exists sessions_token_hash_unique on sessions (token_hash);
create index if not exists sessions_user_idx on sessions (user_id);

create table if not exists auth_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type auth_token_type not null,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists auth_tokens_token_hash_unique on auth_tokens (token_hash);
create index if not exists auth_tokens_user_idx on auth_tokens (user_id);

-- ----------------------------------------------------------------- catalog --
create table if not exists artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null,
  bio text,
  image_url text,
  genre text,
  monthly_listeners integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists artists_slug_unique on artists (slug);

create table if not exists albums (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  artist_id uuid not null references artists(id) on delete cascade,
  cover_url text,
  genre text,
  release_year integer,
  type album_type not null default 'album',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists albums_slug_unique on albums (slug);
create index if not exists albums_artist_idx on albums (artist_id);
create index if not exists albums_release_idx on albums (release_year);

create table if not exists tracks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  artist_id uuid not null references artists(id) on delete cascade,
  album_id uuid references albums(id) on delete set null,
  audio_url text not null,
  cover_url text,
  duration_sec integer not null default 0,
  genre text,
  track_number integer not null default 1,
  is_published boolean not null default true,
  plays integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists tracks_slug_unique on tracks (slug);
create index if not exists tracks_artist_idx on tracks (artist_id);
create index if not exists tracks_album_idx on tracks (album_id);
create index if not exists tracks_genre_idx on tracks (genre);
create index if not exists tracks_published_idx on tracks (is_published);

-- --------------------------------------------------------------- playlists --
create table if not exists playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text,
  cover_url text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists playlists_user_idx on playlists (user_id);
create index if not exists playlists_public_idx on playlists (is_public);

create table if not exists playlist_tracks (
  id uuid primary key default gen_random_uuid(),
  playlist_id uuid not null references playlists(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  position integer not null default 0,
  added_at timestamptz not null default now()
);
create unique index if not exists playlist_tracks_unique on playlist_tracks (playlist_id, track_id);
create index if not exists playlist_tracks_position_idx on playlist_tracks (playlist_id, position);

-- ----------------------------------------------------------- library tables --
create table if not exists liked_songs (
  user_id uuid not null references profiles(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);
create index if not exists liked_songs_user_idx on liked_songs (user_id);

create table if not exists liked_albums (
  user_id uuid not null references profiles(id) on delete cascade,
  album_id uuid not null references albums(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, album_id)
);

create table if not exists liked_playlists (
  user_id uuid not null references profiles(id) on delete cascade,
  playlist_id uuid not null references playlists(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, playlist_id)
);

create table if not exists followed_artists (
  user_id uuid not null references profiles(id) on delete cascade,
  artist_id uuid not null references artists(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, artist_id)
);

create table if not exists recently_played (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  played_at timestamptz not null default now()
);
create index if not exists recently_played_user_idx on recently_played (user_id, played_at);

create table if not exists listening_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  track_id uuid not null references tracks(id) on delete cascade,
  ms_played integer not null default 0,
  played_at timestamptz not null default now()
);
create index if not exists listening_history_user_idx on listening_history (user_id, played_at);

create table if not exists search_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  query text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists search_history_unique on search_history (user_id, query);

-- ===========================================================================
-- Row Level Security
-- ===========================================================================

-- Helper used by admin policies (SECURITY DEFINER avoids recursive policy checks).
create or replace function public.is_admin(uid uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = uid and role = 'admin');
$$;

alter table profiles enable row level security;
alter table user_roles enable row level security;
alter table sessions enable row level security;
alter table auth_tokens enable row level security;
alter table artists enable row level security;
alter table albums enable row level security;
alter table tracks enable row level security;
alter table playlists enable row level security;
alter table playlist_tracks enable row level security;
alter table liked_songs enable row level security;
alter table liked_albums enable row level security;
alter table liked_playlists enable row level security;
alter table followed_artists enable row level security;
alter table recently_played enable row level security;
alter table listening_history enable row level security;
alter table search_history enable row level security;

-- profiles: readable by everyone, writable by the owner (and admins).
drop policy if exists "profiles_select" on profiles;
create policy "profiles_select" on profiles for select using (true);

drop policy if exists "profiles_update_own" on profiles;
create policy "profiles_update_own" on profiles for update using (id = auth.uid() or public.is_admin());

-- user_roles: own role is readable; only admins may change roles.
drop policy if exists "user_roles_select" on user_roles;
create policy "user_roles_select" on user_roles for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "user_roles_admin_write" on user_roles;
create policy "user_roles_admin_write" on user_roles for all using (public.is_admin()) with check (public.is_admin());

-- sessions / auth_tokens: never exposed to client roles (service role bypasses RLS).
drop policy if exists "sessions_deny_all" on sessions;
create policy "sessions_deny_all" on sessions for all using (false) with check (false);

drop policy if exists "auth_tokens_deny_all" on auth_tokens;
create policy "auth_tokens_deny_all" on auth_tokens for all using (false) with check (false);

-- catalog: published rows are public; admins manage everything.
drop policy if exists "artists_public_read" on artists;
create policy "artists_public_read" on artists for select using (true);
drop policy if exists "artists_admin_write" on artists;
create policy "artists_admin_write" on artists for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "albums_public_read" on albums;
create policy "albums_public_read" on albums for select using (true);
drop policy if exists "albums_admin_write" on albums;
create policy "albums_admin_write" on albums for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "tracks_public_read" on tracks;
create policy "tracks_public_read" on tracks for select using (is_published or public.is_admin());
drop policy if exists "tracks_admin_write" on tracks;
create policy "tracks_admin_write" on tracks for all using (public.is_admin()) with check (public.is_admin());

-- playlists: public playlists are readable, private ones only by their owner.
drop policy if exists "playlists_read" on playlists;
create policy "playlists_read" on playlists for select using (is_public or user_id = auth.uid() or public.is_admin());

drop policy if exists "playlists_insert_own" on playlists;
create policy "playlists_insert_own" on playlists for insert with check (user_id = auth.uid());

drop policy if exists "playlists_update_own" on playlists;
create policy "playlists_update_own" on playlists for update using (user_id = auth.uid() or public.is_admin());

drop policy if exists "playlists_delete_own" on playlists;
create policy "playlists_delete_own" on playlists for delete using (user_id = auth.uid() or public.is_admin());

-- playlist_tracks: writable when the parent playlist belongs to the caller.
drop policy if exists "playlist_tracks_read" on playlist_tracks;
create policy "playlist_tracks_read" on playlist_tracks for select using (
  exists (
    select 1 from playlists p
    where p.id = playlist_id and (p.is_public or p.user_id = auth.uid() or public.is_admin())
  )
);

drop policy if exists "playlist_tracks_write" on playlist_tracks;
create policy "playlist_tracks_write" on playlist_tracks for all using (
  exists (select 1 from playlists p where p.id = playlist_id and (p.user_id = auth.uid() or public.is_admin()))
) with check (
  exists (select 1 from playlists p where p.id = playlist_id and (p.user_id = auth.uid() or public.is_admin()))
);

-- member-owned library + activity tables.
drop policy if exists "liked_songs_own" on liked_songs;
create policy "liked_songs_own" on liked_songs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "liked_albums_own" on liked_albums;
create policy "liked_albums_own" on liked_albums for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "liked_playlists_own" on liked_playlists;
create policy "liked_playlists_own" on liked_playlists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "followed_artists_own" on followed_artists;
create policy "followed_artists_own" on followed_artists for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "recently_played_own" on recently_played;
create policy "recently_played_own" on recently_played for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "listening_history_own" on listening_history;
create policy "listening_history_own" on listening_history for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "search_history_own" on search_history;
create policy "search_history_own" on search_history for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ===========================================================================
-- Storage buckets (Supabase): run once, then serve files from storage.
--   insert into storage.buckets (id, name, public)
--   values ('audio', 'audio', true), ('images', 'images', true)
--   on conflict (id) do nothing;
-- Upload validation (MIME type + size) is enforced in /api/upload.
-- ===========================================================================
