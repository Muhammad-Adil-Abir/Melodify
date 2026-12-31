import { z } from "zod";

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Email is required")
  .max(254)
  .regex(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i, "Enter a valid email address");

const uuid = z.string().uuid("Invalid identifier");
const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => value === "" || /^(\/|https?:\/\/)/.test(value), "Enter a valid URL or path")
  .optional()
  .transform((value) => (value ? value : undefined));

export const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  email,
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required").max(100),
});

export const forgotPasswordSchema = z.object({ email });
export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});
export const tokenSchema = z.object({ token: z.string().min(10, "Token is required") });
export const emailResendSchema = z.object({ email });

export const profileSchema = z.object({
  displayName: z.string().trim().min(2).max(60),
  bio: z.string().trim().max(280).optional(),
  avatarUrl: optionalUrl,
});

export const trackInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(140),
  artistId: uuid,
  albumId: uuid.optional().nullable(),
  genre: z.string().trim().max(60).optional().nullable(),
  audioUrl: z.string().trim().min(1, "Upload an audio file first").max(500),
  coverUrl: optionalUrl.nullable(),
  durationSec: z.coerce.number().int().min(1, "Duration is required").max(3600 * 5),
  trackNumber: z.coerce.number().int().min(1).max(99).optional(),
  isPublished: z.boolean().optional(),
});

export const albumInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(140),
  artistId: uuid,
  coverUrl: optionalUrl.nullable(),
  genre: z.string().trim().max(60).optional().nullable(),
  releaseYear: z.coerce.number().int().min(1900).max(new Date().getFullYear() + 1).optional().nullable(),
  type: z.enum(["album", "single", "ep"]).optional(),
});

export const artistInputSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(120),
  bio: z.string().trim().max(1200).optional().nullable(),
  imageUrl: optionalUrl.nullable(),
  genre: z.string().trim().max(60).optional().nullable(),
  monthlyListeners: z.coerce.number().int().min(0).max(500_000_000).optional(),
});

export const playlistInputSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(100),
  description: z.string().trim().max(400).optional().nullable(),
  coverUrl: optionalUrl.nullable(),
  isPublic: z.boolean().optional(),
});

export const playlistTrackInputSchema = z.object({ trackId: uuid });
export const reorderTracksSchema = z.object({ trackIds: z.array(uuid).min(1) });

export const likeSchema = z.object({
  type: z.enum(["song", "album", "playlist"]),
  id: uuid,
});

export const followSchema = z.object({ artistId: uuid });

export const playEventSchema = z.object({
  trackId: uuid,
  msPlayed: z.coerce.number().int().min(0).max(24 * 60 * 60 * 1000).optional(),
});

export const searchHistorySchema = z.object({ query: z.string().trim().min(1).max(80) });

export const adminUserUpdateSchema = z.object({
  action: z.enum(["suspend", "reactivate", "promote", "demote"]),
});

export type TrackInput = z.infer<typeof trackInputSchema>;
export type AlbumInput = z.infer<typeof albumInputSchema>;
export type ArtistInput = z.infer<typeof artistInputSchema>;
export type PlaylistInput = z.infer<typeof playlistInputSchema>;
