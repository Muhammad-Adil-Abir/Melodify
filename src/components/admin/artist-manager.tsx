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
import { formatCount } from "@/lib/utils";
import type { ArtistDTO } from "@/types";

type FormState = {
  name: string;
  genre: string;
  bio: string;
  imageUrl: string | null;
  monthlyListeners: number;
};

export function ArtistManager({ artists }: { artists: ArtistDTO[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ArtistDTO | null>(null);
  const [pending, setPending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({ name: "", genre: "Electronic", bio: "", imageUrl: null, monthlyListeners: 0 });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return artists;
    return artists.filter((artist) => artist.name.toLowerCase().includes(q) || (artist.genre ?? "").toLowerCase().includes(q));
  }, [artists, query]);

  function startCreate() {
    setEditing(null);
    setForm({ name: "", genre: "Electronic", bio: "", imageUrl: null, monthlyListeners: 0 });
    setOpen(true);
  }

  function startEdit(artist: ArtistDTO) {
    setEditing(artist);
    setForm({
      name: artist.name,
      genre: artist.genre ?? "",
      bio: artist.bio ?? "",
      imageUrl: artist.imageUrl,
      monthlyListeners: artist.monthlyListeners,
    });
    setOpen(true);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.name.trim()) return toast.error("An artist name is required.");
    setPending(true);
    try {
      const response = await fetch(editing ? `/api/artists/${editing.id}` : "/api/artists", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          genre: form.genre || null,
          bio: form.bio.trim() || null,
          imageUrl: form.imageUrl || null,
          monthlyListeners: form.monthlyListeners,
        }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) return toast.error(json.error ?? "Could not save that artist.");
      toast.success(editing ? "Artist updated" : "Artist created");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Could not save that artist.");
    } finally {
      setPending(false);
    }
  }

  async function remove(artist: ArtistDTO) {
    if (!window.confirm(`Delete ${artist.name}? This permanently removes their albums and tracks.`)) return;
    setBusyId(artist.id);
    try {
      const response = await fetch(`/api/artists/${artist.id}`, { method: "DELETE" });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) return toast.error(json.error ?? "Could not delete that artist.");
      toast.success("Artist deleted");
      router.refresh();
    } catch {
      toast.error("Could not delete that artist.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Artist management</h1>
          <p className="mt-1 text-sm text-muted">{artists.length} artists · profiles, artwork and discographies.</p>
        </div>
        <Button onClick={startCreate}>
          <Plus className="h-4 w-4" /> New artist
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-2" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter artists…"
          className="pl-10"
          aria-label="Filter artists"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <ul className="divide-y divide-line">
          {filtered.map((artist) => (
            <li key={artist.id} className="flex flex-wrap items-center gap-4 px-4 py-3 transition-colors hover:bg-white/[0.03]">
              <CoverArt
                src={artist.imageUrl}
                alt={artist.name}
                seed={artist.id}
                label={artist.name}
                rounded="rounded-full"
                className="h-12 w-12 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{artist.name}</p>
                <p className="truncate text-xs text-muted">
                  {artist.genre ?? "Uncategorised"} · {formatCount(artist.monthlyListeners)} monthly listeners
                  {typeof artist.followers === "number" ? ` · ${formatCount(artist.followers)} followers` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => startEdit(artist)}
                  aria-label={`Edit ${artist.name}`}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-white/10 hover:text-white"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void remove(artist)}
                  disabled={busyId === artist.id}
                  aria-label={`Delete ${artist.name}`}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-red-500/15 hover:text-red-300"
                >
                  {busyId === artist.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                </button>
              </div>
            </li>
          ))}
          {filtered.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted">No artists found.</li> : null}
        </ul>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title={editing ? "Edit artist" : "Create artist"} description="Artist profiles power the artist page and cards.">
          <form onSubmit={submit} className="space-y-4">
            <Field label="Name">
              <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} maxLength={120} required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Primary genre">
                <Select value={form.genre} onChange={(event) => setForm({ ...form, genre: event.target.value })}>
                  <option value="">Uncategorised</option>
                  {GENRES.map((genre) => (
                    <option key={genre} value={genre}>
                      {genre}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Monthly listeners">
                <Input
                  type="number"
                  min={0}
                  max={500000000}
                  value={form.monthlyListeners}
                  onChange={(event) => setForm({ ...form, monthlyListeners: Number(event.target.value) })}
                />
              </Field>
            </div>
            <Field label="Biography" hint="Shown on the artist page. Up to 1200 characters.">
              <Textarea value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} maxLength={1200} />
            </Field>
            <UploadField
              scope="artist"
              kind="image"
              label="Artist image"
              value={form.imageUrl}
              onChange={(url) => setForm((previous) => ({ ...previous, imageUrl: url }))}
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {editing ? "Save changes" : "Create artist"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
