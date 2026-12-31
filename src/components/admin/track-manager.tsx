"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Badge } from "@/components/ui/misc";
import { CoverArt } from "@/components/music/cover-art";
import { UploadField } from "@/components/admin/upload-field";
import { GENRES } from "@/constants";
import { formatDuration, formatCount } from "@/lib/utils";
import type { TrackDTO } from "@/types";

type ArtistOption = { id: string; name: string };
type AlbumOption = { id: string; title: string; artistId: string; coverUrl: string | null };

type FormState = {
  title: string;
  artistId: string;
  albumId: string;
  genre: string;
  audioUrl: string;
  coverUrl: string | null;
  durationSec: number;
  trackNumber: number;
  isPublished: boolean;
};

export function TrackManager({
  tracks,
  artists,
  albums,
}: {
  tracks: TrackDTO[];
  artists: ArtistOption[];
  albums: AlbumOption[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TrackDTO | null>(null);
  const [pending, setPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(artists[0]?.id ?? ""));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter((track) =>
      [track.title, track.artistName, track.albumTitle ?? "", track.genre ?? ""].some((value) =>
        value.toLowerCase().includes(q),
      ),
    );
  }, [query, tracks]);

  function startCreate() {
    setEditing(null);
    setForm(emptyForm(artists[0]?.id ?? ""));
    setOpen(true);
  }

  function startEdit(track: TrackDTO) {
    setEditing(track);
    setForm({
      title: track.title,
      artistId: track.artistId,
      albumId: track.albumId ?? "",
      genre: track.genre ?? "",
      audioUrl: track.audioUrl,
      coverUrl: track.coverUrl,
      durationSec: track.durationSec,
      trackNumber: 1,
      isPublished: track.isPublished,
    });
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return toast.error("A track title is required.");
    if (!form.audioUrl) return toast.error("Upload or link an audio file first.");
    if (form.durationSec < 1) return toast.error("Duration must be at least 1 second.");

    setPending(true);
    try {
      const response = await fetch(editing ? `/api/tracks/${editing.id}` : "/api/tracks", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          artistId: form.artistId,
          albumId: form.albumId || null,
          genre: form.genre || null,
          audioUrl: form.audioUrl,
          coverUrl: form.coverUrl || null,
          durationSec: form.durationSec,
          trackNumber: form.trackNumber,
          isPublished: form.isPublished,
        }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not save that track.");
        return;
      }
      toast.success(editing ? "Track updated" : "Track created");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Could not save that track.");
    } finally {
      setPending(false);
    }
  }

  async function togglePublish(track: TrackDTO) {
    setBusyId(track.id);
    try {
      const response = await fetch(`/api/tracks/${track.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPublished: !track.isPublished }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) return toast.error(json.error ?? "Could not update that track.");
      toast.success(track.isPublished ? "Track unpublished" : "Track published");
      router.refresh();
    } catch {
      toast.error("Could not update that track.");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(track: TrackDTO) {
    if (!window.confirm(`Delete “${track.title}”? This also removes it from playlists and likes.`)) return;
    setBusyId(track.id);
    try {
      const response = await fetch(`/api/tracks/${track.id}`, { method: "DELETE" });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) return toast.error(json.error ?? "Could not delete that track.");
      toast.success("Track deleted");
      router.refresh();
    } catch {
      toast.error("Could not delete that track.");
    } finally {
      setBusyId(null);
    }
  }

  const albumOptions = albums.filter((album) => album.artistId === form.artistId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Track management</h1>
          <p className="mt-1 text-sm text-muted">{tracks.length} tracks · publish, edit, retarget or delete.</p>
        </div>
        <Button onClick={startCreate}>
          <Plus className="h-4 w-4" /> New track
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter by title, artist, album…"
          className="pl-10"
          aria-label="Filter tracks"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="hidden grid-cols-[minmax(0,2.4fr)_minmax(0,1.4fr)_minmax(0,1.4fr)_90px_90px_140px] gap-4 border-b border-line px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-muted-2 lg:grid">
          <span>Track</span>
          <span>Artist</span>
          <span>Album</span>
          <span>Length</span>
          <span>Plays</span>
          <span className="text-right">Actions</span>
        </div>
        <ul className="divide-y divide-line">
          {filtered.map((track) => (
            <li
              key={track.id}
              className="grid grid-cols-1 gap-3 px-4 py-3 transition-colors hover:bg-white/[0.03] lg:grid-cols-[minmax(0,2.4fr)_minmax(0,1.4fr)_minmax(0,1.4fr)_90px_90px_140px] lg:items-center lg:gap-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CoverArt src={track.coverUrl} alt={track.title} seed={track.albumId ?? track.id} className="h-11 w-11 shrink-0 rounded-lg" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{track.title}</p>
                  <div className="mt-1 flex items-center gap-2">
                    {track.isPublished ? <Badge tone="brand">Published</Badge> : <Badge tone="warning">Draft</Badge>}
                    {track.genre ? <span className="truncate text-[11px] text-muted-2">{track.genre}</span> : null}
                  </div>
                </div>
              </div>
              <p className="truncate text-sm text-muted">{track.artistName}</p>
              <p className="truncate text-sm text-muted">{track.albumTitle ?? "Single"}</p>
              <p className="text-sm tabular-nums text-muted">{formatDuration(track.durationSec)}</p>
              <p className="text-sm tabular-nums text-muted">{formatCount(track.plays)}</p>
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => void togglePublish(track)}
                  disabled={busyId === track.id}
                  aria-label={track.isPublished ? `Unpublish ${track.title}` : `Publish ${track.title}`}
                  title={track.isPublished ? "Unpublish" : "Publish"}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
                >
                  {track.isPublished ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => startEdit(track)}
                  aria-label={`Edit ${track.title}`}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void remove(track)}
                  disabled={busyId === track.id}
                  aria-label={`Delete ${track.title}`}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-red-500/15 hover:text-red-300"
                >
                  {busyId === track.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
            </li>
          ))}
          {filtered.length === 0 ? (
            <li className="px-4 py-10 text-center text-sm text-muted">No tracks match “{query}”.</li>
          ) : null}
        </ul>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          title={editing ? "Edit track" : "Upload track"}
          description="Audio and artwork are uploaded first, then attached to the catalog record."
          className="max-w-2xl"
        >
          <form onSubmit={submit} className="space-y-4">
            <Field label="Title">
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={140} required />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Artist">
                <Select
                  value={form.artistId}
                  onChange={(event) => setForm({ ...form, artistId: event.target.value, albumId: "" })}
                  required
                >
                  {artists.map((artist) => (
                    <option key={artist.id} value={artist.id}>
                      {artist.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Album" hint="Leave empty for a standalone single.">
                <Select value={form.albumId} onChange={(event) => setForm({ ...form, albumId: event.target.value })}>
                  <option value="">No album (single)</option>
                  {albumOptions.map((album) => (
                    <option key={album.id} value={album.id}>
                      {album.title}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Genre">
                <Select value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })}>
                  <option value="">Uncategorised</option>
                  {GENRES.map((genre) => (
                    <option key={genre} value={genre}>
                      {genre}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Duration (seconds)">
                <Input
                  type="number"
                  min={1}
                  max={18000}
                  value={form.durationSec}
                  onChange={(event) => setForm({ ...form, durationSec: Number(event.target.value) })}
                  required
                />
              </Field>
              <Field label="Track number">
                <Input
                  type="number"
                  min={1}
                  max={99}
                  value={form.trackNumber}
                  onChange={(event) => setForm({ ...form, trackNumber: Number(event.target.value) })}
                />
              </Field>
            </div>

            <UploadField
              scope="track"
              kind="audio"
              label="Audio file"
              value={form.audioUrl || null}
              onChange={(url) => setForm((previous) => ({ ...previous, audioUrl: url ?? "" }))}
              onDuration={(seconds) => setForm((previous) => ({ ...previous, durationSec: seconds }))}
            />

            <UploadField
              scope="album"
              kind="image"
              label="Track artwork"
              value={form.coverUrl}
              onChange={(url) => setForm((previous) => ({ ...previous, coverUrl: url }))}
            />

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-surface-2 px-4 py-3">
              <span>
                <span className="block text-sm font-medium text-white">Published</span>
                <span className="block text-xs text-muted">Unpublished tracks stay hidden from the catalog.</span>
              </span>
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(event) => setForm({ ...form, isPublished: event.target.checked })}
                className="h-5 w-5 accent-[#25e07c]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {editing ? "Save changes" : "Create track"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function emptyForm(artistId: string): FormState {
  return {
    title: "",
    artistId,
    albumId: "",
    genre: "Electronic",
    audioUrl: "",
    coverUrl: null,
    durationSec: 0,
    trackNumber: 1,
    isPublished: true,
  };
}
