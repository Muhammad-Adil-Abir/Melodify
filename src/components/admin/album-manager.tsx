"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { CoverArt } from "@/components/music/cover-art";
import { UploadField } from "@/components/admin/upload-field";
import { GENRES } from "@/constants";
import type { AlbumDTO } from "@/types";

type ArtistOption = { id: string; name: string };

type FormState = {
  title: string;
  artistId: string;
  genre: string;
  releaseYear: number;
  type: "album" | "single" | "ep";
  coverUrl: string | null;
};

export function AlbumManager({ albums, artists }: { albums: AlbumDTO[]; artists: ArtistOption[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AlbumDTO | null>(null);
  const [pending, setPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    title: "",
    artistId: artists[0]?.id ?? "",
    genre: "Electronic",
    releaseYear: new Date().getFullYear(),
    type: "album",
    coverUrl: null,
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return albums;
    return albums.filter((album) => album.title.toLowerCase().includes(q) || album.artistName.toLowerCase().includes(q));
  }, [albums, query]);

  function startCreate() {
    setEditing(null);
    setForm({
      title: "",
      artistId: artists[0]?.id ?? "",
      genre: "Electronic",
      releaseYear: new Date().getFullYear(),
      type: "album",
      coverUrl: null,
    });
    setOpen(true);
  }

  function startEdit(album: AlbumDTO) {
    setEditing(album);
    setForm({
      title: album.title,
      artistId: album.artistId,
      genre: album.genre ?? "",
      releaseYear: album.releaseYear ?? new Date().getFullYear(),
      type: album.type,
      coverUrl: album.coverUrl,
    });
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return toast.error("An album title is required.");
    setPending(true);
    try {
      const response = await fetch(editing ? `/api/albums/${editing.id}` : "/api/albums", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.title.trim(),
          artistId: form.artistId,
          genre: form.genre || null,
          releaseYear: form.releaseYear,
          type: form.type,
          coverUrl: form.coverUrl || null,
        }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) return toast.error(json.error ?? "Could not save that album.");
      toast.success(editing ? "Album updated" : "Album created");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Could not save that album.");
    } finally {
      setPending(false);
    }
  }

  async function remove(album: AlbumDTO) {
    if (!window.confirm(`Delete “${album.title}”? Its tracks are kept and become singles.`)) return;
    setBusyId(album.id);
    try {
      const response = await fetch(`/api/albums/${album.id}`, { method: "DELETE" });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) return toast.error(json.error ?? "Could not delete that album.");
      toast.success("Album deleted");
      router.refresh();
    } catch {
      toast.error("Could not delete that album.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Album management</h1>
          <p className="mt-1 text-sm text-muted">{albums.length} releases · create, edit or remove albums.</p>
        </div>
        <Button onClick={startCreate}>
          <Plus className="h-4 w-4" /> New album
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter albums…"
          className="pl-10"
          aria-label="Filter albums"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <ul className="divide-y divide-line">
          {filtered.map((album) => (
            <li key={album.id} className="flex flex-wrap items-center gap-4 px-4 py-3 transition-colors hover:bg-white/[0.03]">
              <CoverArt src={album.coverUrl} alt={album.title} seed={album.id} className="h-12 w-12 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{album.title}</p>
                <p className="truncate text-xs text-muted">
                  {album.artistName} · {album.releaseYear ?? "—"} · {album.type} · {album.trackCount ?? 0} tracks
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(album)}
                  aria-label={`Edit ${album.title}`}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void remove(album)}
                  disabled={busyId === album.id}
                  aria-label={`Delete ${album.title}`}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-red-500/15 hover:text-red-300"
                >
                  {busyId === album.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
            </li>
          ))}
          {filtered.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted">No albums found.</li> : null}
        </ul>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? "Edit album" : "Create album"} description="Albums group tracks under an artist.">
          <form onSubmit={submit} className="space-y-4">
            <Field label="Title">
              <Input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} maxLength={140} required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Artist">
                <Select value={form.artistId} onChange={(event) => setForm({ ...form, artistId: event.target.value })} required>
                  {artists.map((artist) => (
                    <option key={artist.id} value={artist.id}>
                      {artist.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Release type">
                <Select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as FormState["type"] })}>
                  <option value="album">Album</option>
                  <option value="ep">EP</option>
                  <option value="single">Single</option>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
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
              <Field label="Release year">
                <Input
                  type="number"
                  min={1900}
                  max={new Date().getFullYear() + 1}
                  value={form.releaseYear}
                  onChange={(event) => setForm({ ...form, releaseYear: Number(event.target.value) })}
                />
              </Field>
            </div>
            <UploadField
              scope="album"
              kind="image"
              label="Album cover"
              value={form.coverUrl}
              onChange={(url) => setForm((previous) => ({ ...previous, coverUrl: url }))}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {editing ? "Save changes" : "Create album"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
