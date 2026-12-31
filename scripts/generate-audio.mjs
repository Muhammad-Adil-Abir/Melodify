/**
 * Generates Melodify's original, royalty-free demo catalog.
 * Every track is synthesized from scratch (no samples, no third-party audio)
 * and written as 16-bit / 16 kHz mono WAV, which every browser can play.
 *
 *   node scripts/generate-audio.mjs
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SR = 16000;
const OUT_DIR = join(process.cwd(), "public", "audio");

const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
};

/** slug, bpm, root midi, scale, chord progression (scale degrees), lead, drums, seconds */
const TRACKS = [
  { slug: "neon-tide", bpm: 104, root: 45, scale: "minor", prog: [0, 5, 3, 4], lead: "saw", drums: "electro", secs: 23 },
  { slug: "chrome-horizon", bpm: 112, root: 47, scale: "minor", prog: [0, 4, 5, 3], lead: "square", drums: "electro", secs: 22 },
  { slug: "afterglow-drive", bpm: 100, root: 43, scale: "dorian", prog: [0, 3, 4, 5], lead: "saw", drums: "electro", secs: 22 },
  { slug: "midnight-bloom", bpm: 76, root: 48, scale: "minor", prog: [0, 5, 3, 4], lead: "sine", drums: "ambient", arpSteps: 6, secs: 24 },
  { slug: "slow-static", bpm: 72, root: 45, scale: "minor", prog: [0, 3, 0, 4], lead: "sine", drums: "ambient", arpSteps: 4, secs: 23 },
  { slug: "paper-moon-drift", bpm: 80, root: 50, scale: "dorian", prog: [0, 4, 2, 5], lead: "tri", drums: "ambient", secs: 23 },
  { slug: "paper-skies", bpm: 118, root: 52, scale: "major", prog: [0, 4, 5, 3], lead: "tri", drums: "electro", secs: 22 },
  { slug: "postcard-summer", bpm: 124, root: 50, scale: "major", prog: [0, 3, 5, 4], lead: "square", drums: "electro", secs: 21 },
  { slug: "hold-the-light", bpm: 110, root: 48, scale: "major", prog: [0, 5, 4, 3], lead: "saw", drums: "electro", secs: 22 },
  { slug: "gravity-loops", bpm: 88, root: 46, scale: "minor", prog: [0, 4, 5, 3], lead: "tri", drums: "lofi", secs: 23 },
  { slug: "rainy-rooftop", bpm: 84, root: 48, scale: "dorian", prog: [0, 5, 3, 4], lead: "sine", drums: "lofi", secs: 24 },
  { slug: "cassette-sunday", bpm: 90, root: 45, scale: "minor", prog: [0, 2, 5, 4], lead: "tri", drums: "lofi", secs: 22 },
  { slug: "velvet-frequencies", bpm: 92, root: 44, scale: "minor", prog: [0, 5, 3, 4], lead: "sine", drums: "lofi", secs: 23 },
  { slug: "slow-burn", bpm: 86, root: 42, scale: "minor", prog: [0, 3, 5, 4], lead: "sine", drums: "lofi", secs: 24 },
  { slug: "emerald-hour", bpm: 96, root: 47, scale: "dorian", prog: [0, 4, 3, 5], lead: "tri", drums: "lofi", secs: 23 },
  { slug: "solar-ritual", bpm: 122, root: 41, scale: "dorian", prog: [0, 5, 3, 4], lead: "saw", drums: "house", secs: 23 },
  { slug: "golden-dust", bpm: 120, root: 43, scale: "minor", prog: [0, 3, 4, 5], lead: "square", drums: "house", secs: 22 },
  { slug: "dance-the-dusk", bpm: 126, root: 45, scale: "dorian", prog: [0, 4, 5, 3], lead: "saw", drums: "house", secs: 23 },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function osc(wave, phase) {
  const p = phase - Math.floor(phase);
  switch (wave) {
    case "sine":
      return Math.sin(2 * Math.PI * p);
    case "tri":
      return 1 - 4 * Math.abs(p - 0.5);
    case "square":
      return p < 0.5 ? 0.8 : -0.8;
    case "soft":
      return Math.sin(2 * Math.PI * p) + 0.32 * Math.sin(4 * Math.PI * p);
    default:
      return 2 * p - 1; // saw
  }
}

function addNote(buf, startSec, durSec, freq, amp, wave, opts = {}) {
  const { attack = 0.012, decay = 0.3, sustain = 0.1, release = 0.12, vib = 0, vibRate = 5, detune = 0 } = opts;
  const start = Math.max(0, Math.floor(startSec * SR));
  const total = Math.floor(durSec * SR);
  let phase = detune;
  for (let i = 0; i < total; i++) {
    const idx = start + i;
    if (idx >= buf.length) break;
    const t = i / SR;
    let env;
    if (t < attack) env = t / attack;
    else env = sustain + (1 - sustain) * Math.exp(-(t - attack) / Math.max(0.03, decay));
    const tail = durSec - t;
    if (tail < release) env *= Math.max(0, tail / release);
    const f = freq * (1 + (vib ? vib * Math.sin(2 * Math.PI * vibRate * t) : 0));
    phase += f / SR;
    buf[idx] += amp * env * osc(wave, phase);
  }
}

function addKick(buf, startSec, amp) {
  const start = Math.floor(startSec * SR);
  const dur = 0.2;
  let phase = 0;
  for (let i = 0; i < dur * SR; i++) {
    const idx = start + i;
    if (idx >= buf.length) break;
    const t = i / SR;
    const f = 118 * Math.exp(-t * 22) + 44;
    phase += f / SR;
    buf[idx] += amp * Math.exp(-t * 13) * Math.sin(2 * Math.PI * phase);
  }
}

function addNoise(buf, rnd, startSec, durSec, amp, hp = 0.85) {
  const start = Math.floor(startSec * SR);
  let prev = 0;
  for (let i = 0; i < durSec * SR; i++) {
    const idx = start + i;
    if (idx >= buf.length) break;
    const t = i / SR;
    const white = rnd() * 2 - 1;
    const shaped = white - hp * prev;
    prev = white;
    buf[idx] += amp * Math.exp(-t * (40 - hp * 20)) * shaped;
  }
}

function renderTrack(track) {
  const rnd = mulberry32(hashString(track.slug));
  const buf = new Float32Array(Math.ceil(track.secs * SR) + SR);
  const beat = 60 / track.bpm;
  const bar = beat * 4;
  const bars = Math.ceil(track.secs / bar);
  const scale = SCALES[track.scale];
  const midi = (d, oct = 0) => {
    const len = scale.length;
    const o = Math.floor(d / len);
    const s = ((d % len) + len) % len;
    return track.root + oct * 12 + o * 12 + scale[s];
  };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const arpSteps = track.arpSteps ?? 8;

  for (let b = 0; b < bars; b++) {
    const t0 = b * bar;
    const rootDeg = track.prog[b % track.prog.length];

    // warm pad carrying the harmony
    [0, 2, 4].forEach((iv, i) =>
      addNote(buf, t0, bar * 1.02, hz(midi(rootDeg + iv)), 0.085, "soft", {
        attack: 0.4,
        decay: 2.4,
        sustain: 0.32,
        release: 0.6,
        vib: 0.002,
        detune: i * 0.005,
      }),
    );

    // bass pulse on every beat
    for (let q = 0; q < 4; q++) {
      addNote(buf, t0 + q * beat, beat * 0.92, hz(midi(rootDeg, -1)), 0.3, "tri", {
        attack: 0.008,
        decay: 0.55,
        sustain: 0.22,
        release: 0.08,
      });
    }

    // arpeggio
    const chord = [0, 2, 4, 6];
    for (let s = 0; s < arpSteps; s++) {
      const pick = chord[(s + b) % chord.length];
      const oct = s % 4 === 3 ? 1 : 0;
      addNote(buf, t0 + (s * bar) / arpSteps, (bar / arpSteps) * 1.5, hz(midi(rootDeg + pick, oct + 1)), 0.085 + 0.02 * rnd(), track.lead, {
        attack: 0.004,
        decay: 0.2,
        sustain: 0.04,
        release: 0.07,
      });
    }

    // lead motif every other bar
    if (b % 2 === 1) {
      const motif = [0, 2, 4, 2, 5, 4, 2, 0];
      for (let m = 0; m < motif.length; m++) {
        if (rnd() < 0.22) continue;
        addNote(buf, t0 + (m * beat) / 2, beat * 0.58, hz(midi(rootDeg + motif[m] + 5, 1)), 0.12, track.lead, {
          attack: 0.02,
          decay: 0.42,
          sustain: 0.16,
          release: 0.16,
          vib: 0.004,
          vibRate: 5.2,
        });
      }
    }

    // rhythm section
    for (let q = 0; q < 4; q++) {
      if (track.drums === "ambient") {
        if (q === 0) addKick(buf, t0, 0.4);
        if (q === 2 && b % 2 === 0) addNoise(buf, rnd, t0 + q * beat, 0.16, 0.08, 0.7);
        continue;
      }
      if (q % 2 === 0) addKick(buf, t0 + q * beat, 0.5);
      if (q % 2 === 1) addNoise(buf, rnd, t0 + q * beat, 0.11, 0.15, 0.6);
      if (track.drums === "electro" || track.drums === "house") {
        for (let h = 0; h < 2; h++) addNoise(buf, rnd, t0 + (q + h * 0.5) * beat, 0.035, 0.07, 0.95);
      } else if (track.drums === "lofi" && q % 2 === 0) {
        addNoise(buf, rnd, t0 + (q + 0.5) * beat, 0.03, 0.06, 0.93);
      }
    }
  }

  // master: fade, soft clip, normalize
  const length = Math.floor(track.secs * SR);
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const fadeIn = Math.min(1, i / (0.02 * SR));
    const tail = (length - i) / (1.4 * SR);
    const fadeOut = tail < 1 ? Math.max(0, tail) : 1;
    buf[i] = Math.tanh(buf[i] * 1.15) * fadeIn * fadeOut;
    peak = Math.max(peak, Math.abs(buf[i]));
  }
  const gain = peak > 0 ? 0.92 / peak : 1;
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) out[i] = buf[i] * gain;
  return out;
}

function writeWav(path, samples) {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(SR, 24);
  buffer.writeUInt32LE(SR * 2, 28); // byte rate
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  writeFileSync(path, buffer);
}

mkdirSync(OUT_DIR, { recursive: true });
let totalSeconds = 0;
for (const track of TRACKS) {
  const samples = renderTrack(track);
  writeWav(join(OUT_DIR, `${track.slug}.wav`), samples);
  totalSeconds += track.secs;
  console.log(`rendered ${track.slug}.wav (${track.secs}s, ${track.bpm} bpm, ${track.scale})`);
}
console.log(`done: ${TRACKS.length} tracks, ${totalSeconds}s of original audio`);
