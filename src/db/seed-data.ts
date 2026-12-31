/**
 * Demo catalog for Melodify. All audio is synthesized by
 * `scripts/generate-audio.mjs` (original, royalty-free), all artwork is
 * original, and all artist/album names are fictional.
 */

export const demoArtists = [
  {
    slug: "nova-waves",
    name: "Nova Waves",
    genre: "Synthwave",
    imageUrl: "/images/artists/nova-waves.jpg",
    monthlyListeners: 1_842_300,
    bio: "Berlin-based producer crafting neon-soaked synthwave. Nova Waves layers analog arpeggios over slow-burning pads, turning late-night drives into wide-screen cinema.",
  },
  {
    slug: "lumen-fields",
    name: "Lumen Fields",
    genre: "Ambient",
    imageUrl: null,
    monthlyListeners: 742_100,
    bio: "Ambient duo recording between Reykjavik and Lisbon. Lumen Fields build patient, breathing soundscapes for focus, sleep, and long winter mornings.",
  },
  {
    slug: "the-paper-lanterns",
    name: "The Paper Lanterns",
    genre: "Indie Pop",
    imageUrl: null,
    monthlyListeners: 1_102_900,
    bio: "Bright guitars, hand-claps and sun-bleached harmonies. The Paper Lanterns write indie pop about growing up slowly and missing the last train home.",
  },
  {
    slug: "echo-vantage",
    name: "Echo Vantage",
    genre: "Lo-fi Hip Hop",
    imageUrl: "/images/artists/echo-vantage.jpg",
    monthlyListeners: 1_533_400,
    bio: "Beatmaker sampling broken pianos and rainy rooftops. Echo Vantage makes lo-fi instrumentals designed to loop all afternoon.",
  },
  {
    slug: "vela-grey",
    name: "Vela Grey",
    genre: "Alternative R&B",
    imageUrl: "/images/artists/vela-grey.jpg",
    monthlyListeners: 986_500,
    bio: "Velvet vocals over sparse, sub-heavy production. Vela Grey blends alternative R&B with the restraint of a late-night slow jam.",
  },
  {
    slug: "kaya-sol",
    name: "Kaya Sol",
    genre: "Afro House",
    imageUrl: null,
    monthlyListeners: 1_275_800,
    bio: "DJ and percussionist turning sunset sets into afro house rituals. Kaya Sol's records are built for golden hour and open-air dancefloors.",
  },
];

export const demoAlbums = [
  { slug: "neon-tide", title: "Neon Tide", artistSlug: "nova-waves", coverUrl: "/images/covers/neon-tide.jpg", genre: "Synthwave", releaseYear: 2024, type: "album" as const },
  { slug: "midnight-bloom", title: "Midnight Bloom", artistSlug: "lumen-fields", coverUrl: "/images/covers/midnight-bloom.jpg", genre: "Ambient", releaseYear: 2023, type: "album" as const },
  { slug: "paper-skies", title: "Paper Skies", artistSlug: "the-paper-lanterns", coverUrl: "/images/covers/paper-skies.jpg", genre: "Indie Pop", releaseYear: 2025, type: "album" as const },
  { slug: "gravity-loops", title: "Gravity Loops", artistSlug: "echo-vantage", coverUrl: "/images/covers/gravity-loops.jpg", genre: "Lo-fi Hip Hop", releaseYear: 2024, type: "album" as const },
  { slug: "velvet-frequencies", title: "Velvet Frequencies", artistSlug: "vela-grey", coverUrl: "/images/covers/velvet-frequencies.jpg", genre: "Alternative R&B", releaseYear: 2025, type: "album" as const },
  { slug: "solar-ritual", title: "Solar Ritual", artistSlug: "kaya-sol", coverUrl: "/images/covers/solar-ritual.jpg", genre: "Afro House", releaseYear: 2024, type: "album" as const },
];

export const demoTracks = [
  { slug: "neon-tide", title: "Neon Tide", albumSlug: "neon-tide", trackNumber: 1, genre: "Synthwave", plays: 482_310 },
  { slug: "chrome-horizon", title: "Chrome Horizon", albumSlug: "neon-tide", trackNumber: 2, genre: "Synthwave", plays: 351_720 },
  { slug: "afterglow-drive", title: "Afterglow Drive", albumSlug: "neon-tide", trackNumber: 3, genre: "Synthwave", plays: 298_540 },
  { slug: "midnight-bloom", title: "Midnight Bloom", albumSlug: "midnight-bloom", trackNumber: 1, genre: "Ambient", plays: 264_880 },
  { slug: "slow-static", title: "Slow Static", albumSlug: "midnight-bloom", trackNumber: 2, genre: "Ambient", plays: 187_410 },
  { slug: "paper-moon-drift", title: "Paper Moon Drift", albumSlug: "midnight-bloom", trackNumber: 3, genre: "Ambient", plays: 142_960 },
  { slug: "paper-skies", title: "Paper Skies", albumSlug: "paper-skies", trackNumber: 1, genre: "Indie Pop", plays: 396_120 },
  { slug: "postcard-summer", title: "Postcard Summer", albumSlug: "paper-skies", trackNumber: 2, genre: "Indie Pop", plays: 271_530 },
  { slug: "hold-the-light", title: "Hold The Light", albumSlug: "paper-skies", trackNumber: 3, genre: "Indie Pop", plays: 208_770 },
  { slug: "gravity-loops", title: "Gravity Loops", albumSlug: "gravity-loops", trackNumber: 1, genre: "Lo-fi Hip Hop", plays: 512_640 },
  { slug: "rainy-rooftop", title: "Rainy Rooftop", albumSlug: "gravity-loops", trackNumber: 2, genre: "Lo-fi Hip Hop", plays: 437_290 },
  { slug: "cassette-sunday", title: "Cassette Sunday", albumSlug: "gravity-loops", trackNumber: 3, genre: "Lo-fi Hip Hop", plays: 305_180 },
  { slug: "velvet-frequencies", title: "Velvet Frequencies", albumSlug: "velvet-frequencies", trackNumber: 1, genre: "Alternative R&B", plays: 344_610 },
  { slug: "slow-burn", title: "Slow Burn", albumSlug: "velvet-frequencies", trackNumber: 2, genre: "Alternative R&B", plays: 263_950 },
  { slug: "emerald-hour", title: "Emerald Hour", albumSlug: "velvet-frequencies", trackNumber: 3, genre: "Alternative R&B", plays: 179_330 },
  { slug: "solar-ritual", title: "Solar Ritual", albumSlug: "solar-ritual", trackNumber: 1, genre: "Afro House", plays: 421_870 },
  { slug: "golden-dust", title: "Golden Dust", albumSlug: "solar-ritual", trackNumber: 2, genre: "Afro House", plays: 318_240 },
  { slug: "dance-the-dusk", title: "Dance The Dusk", albumSlug: "solar-ritual", trackNumber: 3, genre: "Afro House", plays: 286_510 },
];

export const demoPlaylists = [
  {
    title: "Late Night Frequencies",
    description: "Slow, spacious records for the hours after midnight.",
    isPublic: true,
    trackSlugs: ["midnight-bloom", "velvet-frequencies", "slow-burn", "slow-static", "emerald-hour"],
  },
  {
    title: "Neon Commute",
    description: "Synthwave and indie-pop fuel for the ride home.",
    isPublic: true,
    trackSlugs: ["neon-tide", "chrome-horizon", "afterglow-drive", "postcard-summer", "hold-the-light"],
  },
  {
    title: "Deep Focus",
    description: "Lo-fi loops that stay out of the way.",
    isPublic: true,
    trackSlugs: ["gravity-loops", "rainy-rooftop", "cassette-sunday", "paper-moon-drift"],
  },
  {
    title: "Golden Hour Ritual",
    description: "Warm percussion for the last hour of sunlight.",
    isPublic: true,
    trackSlugs: ["solar-ritual", "golden-dust", "dance-the-dusk", "paper-skies"],
  },
];

export const demoAccounts = [
  { email: "demo@melodify.app", password: "melodify123", displayName: "Demo Listener", role: "user" as const },
  { email: "admin@melodify.app", password: "melodify123", displayName: "Melodify Admin", role: "admin" as const },
];
