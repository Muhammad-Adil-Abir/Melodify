"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Loader2, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { CoverArt } from "@/components/music/cover-art";
import type { PlaylistDTO } from "@/types";

async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  form.append("scope", "playlist");
  const response = await fetch("/api/upload", { method: "POST", body: form });
  const json = (await response.json()) as { ok?: boolean; data?: { url: string }; error?: string };
  if (!response.ok || !json.ok || !json.data?.url) throw new Error(json.error ?? "Upload failed");
  return json.data.url;
}

function ArtworkPicker({
  coverUrl,
  onPicked,
  label,
}: {
  coverUrl: string | null;
  onPicked: (url: string | null) => void;
  label: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onPicked(url);
      toast.success("Artwork uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload that image.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-4">
      <CoverArt src={coverUrl} alt={label} seed={label} label={label} className="h-20 w-20 shrink-0 rounded-xl" />
      <div className="space-y-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
        <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {uploading ? "Uploading…" : "Upload artwork"}
        </Button>
        {coverUrl ? (
          <button type="button" onClick={() => onPicked(null)} className="block text-xs text-muted hover:text-white">
            Remove artwork
          </button>
        ) : (
          <p className="text-xs text-muted-2">JPG, PNG, WEBP or GIF up to 6 MB.</p>
        )}
      </div>
    </div>
  );
}

export function CreatePlaylistButton({ size = "md" }: { size?: "sm" | "md" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (title.trim().length < 1) {
      toast.error("Give your playlist a name first.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch("/api/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          isPublic,
          coverUrl: coverUrl ?? undefined,
        }),
      });
      const json = (await response.json()) as { ok?: boolean; data?: { playlist: PlaylistDTO }; error?: string };
      if (!response.ok || !json.ok || !json.data?.playlist) {
        toast.error(json.error ?? "Could not create that playlist.");
        return;
      }
      toast.success("Playlist created");
      setOpen(false);
      setTitle("");
      setDescription("");
      setCoverUrl(null);
      router.push(`/playlist/${json.data.playlist.id}`);
      router.refresh();
    } catch {
      toast.error("Could not create that playlist.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <Button size={size} onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Create playlist
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent title="Create playlist" description="Give it a name, artwork and decide who can see it.">
          <form onSubmit={submit} className="space-y-4">
            <Field label="Name">
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} placeholder="Late night drive" required />
            </Field>
            <Field label="Description" hint="Optional — shown on the playlist page.">
              <Textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={400} placeholder="What is this playlist about?" />
            </Field>
            <Field label="Artwork">
              <ArtworkPicker coverUrl={coverUrl} onPicked={setCoverUrl} label={title || "New playlist"} />
            </Field>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-surface-2 px-4 py-3">
              <span>
                <span className="block text-sm font-medium text-white">Public playlist</span>
                <span className="block text-xs text-muted">Anyone with the link can listen to it.</span>
              </span>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(event) => setIsPublic(event.target.checked)}
                className="h-5 w-5 accent-[#25e07c]"
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Create playlist
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function PlaylistSettingsDialog({
  playlist,
  open,
  onOpenChange,
  onDeleted,
}: {
  playlist: { id: string; title: string; description: string | null; coverUrl: string | null; isPublic: boolean };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(playlist.title);
  const [description, setDescription] = useState(playlist.description ?? "");
  const [isPublic, setIsPublic] = useState(playlist.isPublic);
  const [coverUrl, setCoverUrl] = useState<string | null>(playlist.coverUrl);
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (title.trim().length < 1) {
      toast.error("A playlist needs a name.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch(`/api/playlists/${playlist.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || null,
          isPublic,
          coverUrl: coverUrl ?? null,
        }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not save those changes.");
        return;
      }
      toast.success("Playlist updated");
      onOpenChange(false);
      router.refresh();
    } catch {
      toast.error("Could not save those changes.");
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (!window.confirm("Delete this playlist? This cannot be undone.")) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/playlists/${playlist.id}`, { method: "DELETE" });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast.error(json.error ?? "Could not delete that playlist.");
        return;
      }
      toast.success("Playlist deleted");
      onOpenChange(false);
      onDeleted?.();
      router.push("/library");
      router.refresh();
    } catch {
      toast.error("Could not delete that playlist.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Edit playlist" description="Update the details or delete this playlist.">
        <form onSubmit={save} className="space-y-4">
          <Field label="Name">
            <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} required />
          </Field>
          <Field label="Description">
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={400} />
          </Field>
          <Field label="Artwork">
            <ArtworkPicker coverUrl={coverUrl} onPicked={setCoverUrl} label={title || playlist.title} />
          </Field>
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-surface-2 px-4 py-3">
            <span>
              <span className="block text-sm font-medium text-white">Public playlist</span>
              <span className="block text-xs text-muted">Turn off to make it private to your account.</span>
            </span>
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(event) => setIsPublic(event.target.checked)}
              className="h-5 w-5 accent-[#25e07c]"
            />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button type="button" variant="danger" onClick={() => void remove()} disabled={deleting}>
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete playlist
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Settings2 className="h-4 w-4" />}
                Save changes
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
