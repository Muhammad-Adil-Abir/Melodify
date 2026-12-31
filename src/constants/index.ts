export const APP_NAME = "Melodify";
export const APP_TAGLINE = "Your Music. Your Mood. Your World.";

export const GENRES = [
  "Synthwave",
  "Ambient",
  "Indie Pop",
  "Lo-fi Hip Hop",
  "Alternative R&B",
  "Afro House",
  "Electronic",
  "Chill",
  "Focus",
  "Workout",
] as const;

export const GENRE_CARDS = [
  { name: "Synthwave", gradient: "from-fuchsia-600 to-indigo-700" },
  { name: "Ambient", gradient: "from-emerald-600 to-teal-800" },
  { name: "Indie Pop", gradient: "from-amber-500 to-rose-600" },
  { name: "Lo-fi Hip Hop", gradient: "from-sky-700 to-slate-900" },
  { name: "Alternative R&B", gradient: "from-violet-700 to-purple-950" },
  { name: "Afro House", gradient: "from-orange-600 to-red-800" },
  { name: "Electronic", gradient: "from-lime-500 to-emerald-800" },
  { name: "Chill", gradient: "from-cyan-600 to-blue-900" },
  { name: "Focus", gradient: "from-slate-600 to-zinc-900" },
  { name: "Workout", gradient: "from-rose-600 to-fuchsia-800" },
];

export const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB

export const AUDIO_MIME_TYPES = ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/ogg", "audio/mp4", "audio/aac", "audio/webm"];
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const AUDIO_EXTENSIONS = [".mp3", ".wav", ".ogg", ".m4a", ".aac", ".flac", ".webm"];
export const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"];

export const SESSION_COOKIE = "melodify_session";
export const SESSION_DAYS = 30;

export const SEARCH_HISTORY_LIMIT = 8;
export const PAGE_SIZE = 24;
export const TRACK_UPLOAD_DIR = "storage/uploads/audio";
export const IMAGE_UPLOAD_DIR = "storage/uploads/images";
