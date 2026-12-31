import { readFile, stat } from "node:fs/promises";
import { extname, join } from "node:path";

export const dynamic = "force-dynamic";

const MIME_TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

/** GET /api/files/[folder]/[name] — streams uploaded media with byte-range support. */
export async function GET(request: Request, { params }: { params: Promise<{ folder: string; second: string }> }) {
  const { folder, second } = await params;
  const segments = [folder, second].filter((segment) => /^[A-Za-z0-9._-]+$/.test(segment) && segment !== "." && segment !== "..");
  if (segments.length !== 2) return new Response("Not found", { status: 404 });

  const root = join(process.cwd(), "storage", "uploads");
  const filePath = join(root, ...segments);
  if (!filePath.startsWith(root)) return new Response("Not found", { status: 404 });

  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new Response("Not found", { status: 404 });

    const data = await readFile(filePath);
    const total = data.byteLength;
    const contentType = MIME_TYPES[extname(filePath).toLowerCase()] ?? "application/octet-stream";
    const baseHeaders = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
    };

    const range = request.headers.get("range");
    if (range) {
      const match = /bytes=(\d*)-(\d*)/.exec(range);
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
        if (Number.isFinite(start) && start <= end && start < total) {
          const chunk = data.subarray(start, end + 1);
          return new Response(new Uint8Array(chunk), {
            status: 206,
            headers: { ...baseHeaders, "Content-Length": String(chunk.byteLength), "Content-Range": `bytes ${start}-${end}/${total}` },
          });
        }
        return new Response("Range not satisfiable", { status: 416, headers: { "Content-Range": `bytes */${total}` } });
      }
    }

    return new Response(new Uint8Array(data), { status: 200, headers: { ...baseHeaders, "Content-Length": String(total) } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
