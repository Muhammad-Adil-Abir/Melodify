"use client";

import { useRef, useState } from "react";
import { CheckCircle2, FileAudio, ImagePlus, Loader2, UploadCloud, X } from "lucide-react";
import { CoverArt } from "@/components/music/cover-art";
import { cn } from "@/lib/utils";

export type UploadScope = "track" | "album" | "artist" | "playlist";
type UploadKind = "audio" | "image";

const ACCEPT: Record<UploadKind, string> = {
  audio: "audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/aac,audio/webm",
  image: "image/png,image/jpeg,image/webp,image/gif,image/avif",
};

const MAX_BYTES: Record<UploadKind, number> = {
  audio: 25 * 1024 * 1024,
  image: 6 * 1024 * 1024,
};

function uploadWithProgress(form: FormData, onProgress: (percent: number) => void): Promise<{ url: string; fileName: string; size: number }> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", "/api/upload");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    request.onload = () => {
      try {
        const json = JSON.parse(request.responseText) as { ok?: boolean; data?: { url: string; fileName: string; size: number }; error?: string };
        if (request.status >= 200 && request.status < 300 && json.ok && json.data) resolve(json.data);
        else reject(new Error(json.error ?? "Upload failed."));
      } catch {
        reject(new Error("Unexpected response from the server."));
      }
    };
    request.onerror = () => reject(new Error("Network error while uploading."));
    request.send(form);
  });
}

function readAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      URL.revokeObjectURL(url);
      resolve(Math.round(duration));
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

export function UploadField({
  scope,
  kind,
  value,
  onChange,
  onDuration,
  label,
  hint,
}: {
  scope: UploadScope;
  kind: UploadKind;
  value: string | null;
  onChange: (url: string | null) => void;
  onDuration?: (seconds: number) => void;
  label: string;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > MAX_BYTES[kind]) {
      setError(`That file is too large. Maximum size is ${Math.round(MAX_BYTES[kind] / (1024 * 1024))} MB.`);
      return;
    }
    if (file.size === 0) {
      setError("That file is empty.");
      return;
    }

    setProgress(0);
    setFileName(file.name);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("scope", scope);
      const data = await uploadWithProgress(form, setProgress);
      onChange(data.url);
      if (kind === "audio" && onDuration) {
        const duration = await readAudioDuration(file);
        if (duration > 0) onDuration(duration);
      }
      setProgress(100);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed.");
      setProgress(null);
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  const uploading = progress !== null && progress < 100;

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT[kind]}
        className="hidden"
        onChange={(event) => void handleFile(event.target.files?.[0])}
      />

      {kind === "image" ? (
        <div className="flex items-center gap-4">
          <CoverArt
            src={value}
            alt={label}
            seed={value ?? label}
            label={label}
            className="h-20 w-20 shrink-0 rounded-xl"
          />
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-white/8 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {uploading ? "Uploading…" : value ? "Replace image" : "Upload image"}
            </button>
            {value ? (
              <button type="button" onClick={() => onChange(null)} className="flex items-center gap-1 text-xs text-muted hover:text-white">
                <X className="h-3 w-3" /> Remove image
              </button>
            ) : (
              <p className="text-xs text-muted-2">{hint ?? "JPG, PNG, WEBP, GIF or AVIF up to 6 MB."}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-line bg-surface-2 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-brand px-4 text-sm font-bold text-[#04170c] transition-colors hover:bg-[#4bec95] disabled:opacity-60"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {uploading ? "Uploading…" : "Choose audio file"}
            </button>
            {value ? (
              <span className="inline-flex items-center gap-2 text-xs text-brand">
                <CheckCircle2 className="h-4 w-4" /> Audio ready
              </span>
            ) : (
              <span className="text-xs text-muted-2">{hint ?? "MP3, WAV, OGG, M4A, AAC or WEBM up to 25 MB."}</span>
            )}
          </div>

          {progress !== null ? (
            <div className="mt-3">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn("h-full rounded-full transition-all duration-200", progress === 100 ? "bg-brand" : "bg-brand/70")}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-1.5 flex items-center gap-2 text-[11px] text-muted">
                {progress === 100 ? <CheckCircle2 className="h-3 w-3 text-brand" /> : <FileAudio className="h-3 w-3" />}
                {fileName} · {progress}%
              </p>
            </div>
          ) : null}
        </div>
      )}

      {value ? <p className="break-all text-[11px] text-muted-2">Stored at {value}</p> : null}
      {error ? <p className="text-xs text-red-400">{error}</p> : null}
    </div>
  );
}
