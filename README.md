<div align="center">

# 🎵 Melodify – Your Music. Your Mood. Your World.

<p>
  <strong>A Modern Full-Stack Music Streaming Platform</strong>
</p>

<p>
  Discover music, create playlists, follow artists, and enjoy a personalized listening experience.
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
</p>

<p>
  <img src="https://img.shields.io/badge/Status-In_Development-orange?style=flat-square" alt="Project Status" />
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/Responsive-Yes-success?style=flat-square" alt="Responsive" />
</p>

<br />

<img src="screenshots/home.png" alt="Melodify UI Preview" width="100%" />

</div>

---

## 📖 About The Project

**Melodify** is a modern, full-stack music streaming platform inspired by popular music streaming services, designed with its own unique identity and user experience.

The platform allows users to discover music, stream tracks, create personalized playlists, follow artists, save favorite albums, and manage their personal music libraries.

Melodify also features a comprehensive administrator dashboard that provides tools for managing users, artists, albums, tracks, playlists, and media uploads.

Built with modern web technologies, Melodify focuses on performance, scalability, security, accessibility, and an engaging user experience.

---

## ✨ Project Highlights

- 🎧 Real-time music streaming with an HTML5 audio player.
- 🔐 Secure authentication and user management.
- 🎵 Music discovery and personalized recommendations.
- 📀 Artist, album, and track management.
- ❤️ Like songs, albums, and playlists.
- 🎼 Create and manage custom playlists.
- 🔍 Search music, artists, albums, and playlists.
- 📚 Personalized music library and listening history.
- 🛠️ Advanced administrator dashboard.
- ☁️ Cloud-based database and media storage.
- 📱 Fully responsive desktop and mobile experience.

---

## 🚀 Features

### 🎧 Music Player
- Play and pause music.
- Previous and next track controls.
- Interactive progress bar.
- Seek to any position in a track.
- Volume adjustment.
- Mute and unmute.
- Shuffle playback.
- Repeat and repeat-one modes.
- Queue management.
- Album artwork and track information.
- Persistent playback across page navigation.
- Audio loading and playback error handling.

### 🔐 Authentication & User Accounts
- User registration and login.
- Supabase authentication.
- Email verification.
- Google OAuth authentication.
- Forgot password functionality.
- Password reset.
- Secure session management.
- User profile management.
- Protected routes and authorization.

### 🏠 Music Discovery
- Personalized home dashboard.
- Recently played tracks.
- Trending music.
- Featured playlists.
- Popular artists.
- Popular albums.
- New releases.
- Recommended music.
- Music categories and genres.

### 🔍 Search & Explore
- Search songs.
- Search albums.
- Search artists.
- Search playlists.
- Debounced search.
- Search suggestions.
- Search history.
- Browse music by category.

### 🎼 Playlist Management
- Create custom playlists.
- Edit playlist information.
- Delete playlists.
- Upload playlist artwork.
- Add and remove tracks.
- Reorder playlist tracks.
- Public and private playlists.
- Like and share playlists.

### ❤️ Personal Music Library
- Liked songs.
- Saved albums.
- Followed artists.
- Created playlists.
- Recently played music.
- Listening history.
- Personalized user preferences.

### 🛠️ Administrator Dashboard
- Dashboard overview and statistics.
- User management.
- Track management.
- Album management.
- Artist management.
- Playlist management.
- Audio file uploads.
- Album artwork uploads.
- Artist image management.
- Genre management.
- Publish and unpublish tracks.
- Administrative role-based permissions.

---

## 🧰 Technology Stack

Melodify uses a modern full-stack architecture.

### Frontend

| Technology | Purpose |
| :--- | :--- |
| **Next.js (App Router)** | React framework |
| **React.js** | UI development |
| **TypeScript** | Type safety |
| **Tailwind CSS** | Styling |
| **shadcn/ui** | UI components |
| **Lucide React** | Icons |
| **Framer Motion** | Animations |
| **Zustand** | Global player state |
| **React Hook Form** | Form management |
| **Zod** | Schema validation |
| **TanStack Query** | Server state management |

### Backend & Database

| Technology | Purpose |
| :--- | :--- |
| **Supabase** | Backend infrastructure |
| **PostgreSQL** | Relational database |
| **Supabase Auth** | Authentication |
| **Supabase Storage** | Audio and image storage |
| **Supabase Realtime** | Real-time updates |
| **Row Level Security** | Database authorization |

### Deployment & Development

| Technology | Purpose |
| :--- | :--- |
| **Git** | Version control |
| **GitHub** | Source code hosting |
| **Vercel** | Application deployment |
| **npm** | Package management |

---

## 🏗️ Project Architecture

```text
melodify/
│
├── public/
│   ├── images/
│   └── icons/
│
├── screenshots/
│   └── home.png
│
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   └── register/
│   │   │
│   │   ├── (main)/
│   │   │   ├── page.tsx
│   │   │   ├── search/
│   │   │   ├── library/
│   │   │   └── playlist/
│   │   │
│   │   ├── album/
│   │   ├── artist/
│   │   │
│   │   ├── admin/
│   │   │   ├── page.tsx
│   │   │   ├── tracks/
│   │   │   ├── albums/
│   │   │   ├── artists/
│   │   │   └── users/
│   │   │
│   │   ├── api/
│   │   ├── globals.css
│   │   └── layout.tsx
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── music/
│   │   ├── player/
│   │   ├── playlist/
│   │   ├── admin/
│   │   ├── auth/
│   │   └── ui/
│   │
│   ├── store/
│   ├── hooks/
│   ├── services/
│   ├── lib/
│   │   └── supabase/
│   ├── types/
│   ├── utils/
│   └── constants/
│
├── supabase/
│   ├── migrations/
│   └── seed.sql
│
├── .env.example
├── .gitignore
├── README.md
├── LICENSE
├── package.json
└── next.config.ts
