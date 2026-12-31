"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Play } from "lucide-react";
import { CoverArt } from "@/components/music/cover-art";
import { playCollectionFromApi, playTracks } from "@/lib/player-actions";
import { cn, formatCount } from "@/lib/utils";
import type { AlbumDTO, ArtistDTO, PlaylistDTO, TrackDTO } from "@/types";

export function CardGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5", className)}>{children}</div>
  );
}

export function PlayOverlay({
  onClick,
  label,
  className,
}: {
  onClick: (event: React.MouseEvent) => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "absolute bottom-2 right-2 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-brand text-[#04170c] opacity-0 shadow-[0_12px_30px_-8px_rgba(37,224,124,0.8)] transition-all duration-200 hover:scale-105 focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100",
        className,
      )}
    >
      <Play className="ml-0.5 h-5 w-5 fill-current" />
    </button>
  );
}

function CardShell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
      whileHover={{ y: -3 }}
      className={cn(
        "group relative flex flex-col rounded-2xl border border-transparent bg-surface/60 p-3 transition-colors duration-200 hover:border-line hover:bg-surface-2",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

export function AlbumCard({ album }: { album: AlbumDTO }) {
  return (
    <CardShell>
      <div className="relative mb-3">
        <Link href={`/album/${album.id}`} aria-label={`Open album ${album.title}`}>
          <CoverArt
            src={album.coverUrl}
            alt={`${album.title} by ${album.artistName}`}
            seed={album.id}
            className="aspect-square w-full rounded-xl"
          />
        </Link>
        <PlayOverlay
          label={`Play ${album.title}`}
          onClick={(event) => {
            event.preventDefault();
            void playCollectionFromApi(`/api/albums/${album.id}`);
          }}
        />
      </div>
      <Link href={`/album/${album.id}`} className="truncate text-sm font-semibold text-white hover:text-brand">
        {album.title}
      </Link>
      <Link href={`/artist/${album.artistId}`} className="mt-0.5 truncate text-xs text-muted hover:text-white">
        {album.artistName}
      </Link>
      <p className="mt-1.5 text-[11px] text-muted-2">
        {album.releaseYear ?? "—"} · {album.type === "single" ? "Single" : `${album.trackCount ?? 0} tracks`}
      </p>
    </CardShell>
  );
}

export function ArtistCard({ artist }: { artist: ArtistDTO }) {
  return (
    <CardShell className="items-start">
      <div className="relative mb-3 w-full">
        <Link href={`/artist/${artist.id}`} aria-label={`Open artist ${artist.name}`}>
          <CoverArt
            src={artist.imageUrl}
            alt={artist.name}
            seed={artist.id}
            label={artist.name}
            rounded="rounded-full"
            className="aspect-square w-full"
          />
        </Link>
        <PlayOverlay
          label={`Play ${artist.name}`}
          className="bottom-1 right-1"
          onClick={(event) => {
            event.preventDefault();
            void playCollectionFromApi(`/api/artists/${artist.id}`, "topTracks");
          }}
        />
      </div>
      <Link href={`/artist/${artist.id}`} className="truncate text-sm font-semibold text-white hover:text-brand">
        {artist.name}
      </Link>
      <p className="mt-0.5 truncate text-xs text-muted">{artist.genre ?? "Artist"}</p>
      <p className="mt-1.5 text-[11px] text-muted-2">{formatCount(artist.monthlyListeners)} monthly listeners</p>
    </CardShell>
  );
}

export function PlaylistCard({ playlist }: { playlist: PlaylistDTO }) {
  return (
    <CardShell>
      <div className="relative mb-3">
        <Link href={`/playlist/${playlist.id}`} aria-label={`Open playlist ${playlist.title}`}>
          <CoverArt
            src={playlist.coverUrl}
            alt={playlist.title}
            seed={playlist.id}
            label={playlist.title}
            className="aspect-square w-full rounded-xl"
          />
        </Link>
        <PlayOverlay
          label={`Play ${playlist.title}`}
          onClick={(event) => {
            event.preventDefault();
            void playCollectionFromApi(`/api/playlists/${playlist.id}`);
          }}
        />
      </div>
      <Link href={`/playlist/${playlist.id}`} className="truncate text-sm font-semibold text-white hover:text-brand">
        {playlist.title}
      </Link>
      <p className="mt-0.5 line-clamp-2 text-xs text-muted">
        {playlist.description || `Curated by ${playlist.ownerName ?? "Melodify"}`}
      </p>
      <p className="mt-1.5 text-[11px] text-muted-2">{playlist.trackCount} tracks</p>
    </CardShell>
  );
}

export function TrackCard({ track, tracks, index }: { track: TrackDTO; tracks?: TrackDTO[]; index?: number }) {
  return (
    <CardShell>
      <div className="relative mb-3">
        <CoverArt
          src={track.coverUrl}
          alt={track.title}
          seed={track.albumId ?? track.id}
          className="aspect-square w-full rounded-xl"
        />
        <PlayOverlay
          label={`Play ${track.title}`}
          onClick={(event) => {
            event.preventDefault();
            playTracks(tracks ?? [track], index ?? 0);
          }}
        />
      </div>
      <p className="truncate text-sm font-semibold text-white" title={track.title}>
        {track.title}
      </p>
      <Link href={`/artist/${track.artistId}`} className="mt-0.5 truncate text-xs text-muted hover:text-white">
        {track.artistName}
      </Link>
      <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-muted-2">
        {track.genre ? <span className="truncate">{track.genre}</span> : null}
        <span>·</span>
        <span>{formatCount(track.plays)} plays</span>
      </p>
    </CardShell>
  );
}
