"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { UploadField } from "@/components/admin/upload-field";

const SCOPES = [
  {
    id: "audio",
    title: "Audio files",
    description: "Track masters served through /api/files with byte-range support.",
    scope: "track" as const,
    kind: "audio" as const,
  },
  {
    id: "album",
    title: "Album covers",
    description: "Square artwork shown on album pages and cards.",
    scope: "album" as const,
    kind: "image" as const,
  },
  {
    id: "artist",
    title: "Artist images",
    description: "Portrait artwork for artist profiles.",
    scope: "artist" as const,
    kind: "image" as const,
  },
  {
    id: "playlist",
    title: "Playlist artwork",
    description: "Cover art for playlists (members can upload this too).",
    scope: "playlist" as const,
    kind: "image" as const,
  },
];

export function UploadCenter() {
  const [urls, setUrls] = useState<Record<string, string | null>>({});
  const [copied, setCopied] = useState<string | null>(null);

  async function copy(id: string, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(id);
      toast.success("URL copied");
      setTimeout(() => setCopied(null), 1800);
    } catch {
      toast.error("Could not copy the URL.");
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {SCOPES.map((item) => (
        <div key={item.id} className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="text-lg font-bold tracking-tight">{item.title}</h2>
          <p className="mt-1 text-sm text-muted">{item.description}</p>
          <div className="mt-4">
            <UploadField
              scope={item.scope}
              kind={item.kind}
              label={item.kind === "audio" ? "Audio file" : "Image file"}
              value={urls[item.id] ?? null}
              onChange={(url) => setUrls((previous) => ({ ...previous, [item.id]: url }))}
            />
          </div>
          {urls[item.id] ? (
            <button
              type="button"
              onClick={() => void copy(item.id, urls[item.id] as string)}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/8 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/15"
            >
              {copied === item.id ? <Check className="h-3.5 w-3.5 text-brand" /> : <Copy className="h-3.5 w-3.5" />}
              Copy URL for use in the catalog forms
            </button>
          ) : null}
        </div>
      ))}
    </div>
  );
}
