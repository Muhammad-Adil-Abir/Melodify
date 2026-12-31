import type { LucideIcon } from "lucide-react";

/** Serializable track shape shared between server queries and client components. */
export type TrackDTO = {
  id: string;
  title: string;
  slug: string;
  audioUrl: string;
  coverUrl: string | null;
  durationSec: number;
  genre: string | null;
  plays: number;
  isPublished: boolean;
  artistId: string;
  artistName: string;
  albumId: string | null;
  albumTitle: string | null;
};

export type ArtistDTO = {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  imageUrl: string | null;
  genre: string | null;
  monthlyListeners: number;
  followers?: number;
  isFollowing?: boolean;
};

export type AlbumDTO = {
  id: string;
  title: string;
  slug: string;
  coverUrl: string | null;
  releaseYear: number | null;
  genre: string | null;
  type: "album" | "single" | "ep";
  artistId: string;
  artistName: string;
  trackCount?: number;
};

export type PlaylistDTO = {
  id: string;
  title: string;
  description: string | null;
  coverUrl: string | null;
  isPublic: boolean;
  userId: string;
  ownerName?: string;
  trackCount: number;
  totalSeconds?: number;
  likes?: number;
  createdAt?: string;
};

export type SessionUser = {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  role: "user" | "admin";
  emailVerified: boolean;
  isSuspended: boolean;
  provider: string;
  createdAt?: string;
};

export type SearchResults = {
  tracks: TrackDTO[];
  albums: AlbumDTO[];
  artists: ArtistDTO[];
  playlists: PlaylistDTO[];
};

export type HomeSection<T> = {
  key: string;
  title: string;
  subtitle?: string;
  items: T[];
};

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export type AdminStat = {
  label: string;
  value: number;
  hint?: string;
  icon?: LucideIcon;
};

export type PlayEvent = {
  trackId: string;
  msPlayed: number;
};
