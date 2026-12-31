import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { getSessionUser } from "@/lib/auth";
import { fail, handleRouteError, ok } from "@/lib/http";
import {
  AUDIO_EXTENSIONS,
  AUDIO_MIME_TYPES,
  IMAGE_EXTENSIONS,
  IMAGE_MIME_TYPES,
  MAX_AUDIO_BYTES,
  MAX_IMAGE_BYTES,
} from "@/constants";

/** Upload scopes that require administrator privileges. */
const ADMIN_SCOPES = new Set(["track", "album", "artist"]);

/**
 * POST /api/upload — multipart form data: `file` + `scope`.
 * Audio goes to storage/uploads/audio, images to storage/uploads/images.
 * Files are validated by extension, MIME type, and size, then served through
 * /api/files/[...path].
 */
export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return fail("You must be signed in to upload files.", 401);
    if (user.isSuspended) return fail("This account has been suspended.", 403);

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return fail("Upload must be sent as multipart form data.", 400);
    }

    const scope = String(form.get("scope") ?? "playlist");
    const file = form.get("file");
    if (!(file instanceof File)) return fail("No file was provided.", 400);

    if (ADMIN_SCOPES.has(scope) && user.role !== "admin") {
      return fail("Administrator access is required to upload catalog media.", 403);
    }

    const isAudio = scope === "track";
    const allowedExtensions = isAudio ? AUDIO_EXTENSIONS : IMAGE_EXTENSIONS;
    const allowedMimeTypes = isAudio ? AUDIO_MIME_TYPES : IMAGE_MIME_TYPES;
    const maxBytes = isAudio ? MAX_AUDIO_BYTES : MAX_IMAGE_BYTES;

    const extension = extname(file.name).toLowerCase();
    if (!allowedExtensions.includes(extension)) {
      return fail(`Unsupported file type. Allowed: ${allowedExtensions.join(", ")}`, 415);
    }
    if (file.type && !allowedMimeTypes.includes(file.type)) {
      return fail("That file type is not allowed for this upload.", 415);
    }
    if (file.size === 0) return fail("That file is empty.", 400);
    if (file.size > maxBytes) {
      return fail(`File is too large. The maximum size is ${Math.round(maxBytes / (1024 * 1024))} MB.`, 413);
    }

    const folder = isAudio ? "audio" : "images";
    const fileName = `${randomUUID()}${extension}`;
    const directory = join(process.cwd(), "storage", "uploads", folder);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, fileName), Buffer.from(await file.arrayBuffer()));

    return ok(
      {
        url: `/api/files/${folder}/${fileName}`,
        fileName: file.name,
        size: file.size,
        kind: isAudio ? "audio" : "image",
      },
      201,
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
