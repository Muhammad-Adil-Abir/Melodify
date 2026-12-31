import { UploadCenter } from "@/components/admin/upload-center";
import { MAX_AUDIO_BYTES, MAX_IMAGE_BYTES, AUDIO_EXTENSIONS, IMAGE_EXTENSIONS } from "@/constants";

export default function AdminUploadsPage() {
  return (
    <div className="space-y-8">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-brand">Media pipeline</p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">Upload center</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          Uploads are validated on the server by extension, MIME type and size before being written to disk and served
          through an authenticated media route.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs uppercase tracking-wide text-muted-2">Accepted audio</p>
          <p className="mt-2 text-sm text-white">{AUDIO_EXTENSIONS.join(", ")}</p>
          <p className="mt-1 text-xs text-muted">Up to {Math.round(MAX_AUDIO_BYTES / (1024 * 1024))} MB per file</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs uppercase tracking-wide text-muted-2">Accepted images</p>
          <p className="mt-2 text-sm text-white">{IMAGE_EXTENSIONS.join(", ")}</p>
          <p className="mt-1 text-xs text-muted">Up to {Math.round(MAX_IMAGE_BYTES / (1024 * 1024))} MB per file</p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-4">
          <p className="text-xs uppercase tracking-wide text-muted-2">Access rules</p>
          <p className="mt-2 text-sm text-white">Catalog uploads: admins only</p>
          <p className="mt-1 text-xs text-muted">Playlist artwork: any signed-in member</p>
        </div>
      </section>

      <UploadCenter />

      <p className="text-xs text-muted-2">
        Note: uploaded files live in <code className="text-muted">storage/uploads</code> on the server filesystem. On
        serverless hosting (e.g. Vercel) point this at object storage — the upload route is the single place that needs
        to change.
      </p>
    </div>
  );
}
