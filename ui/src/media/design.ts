// The choices that give one album its own look: colours and layouts. How its record is pressed is in `finishes.ts`.
// A design is a few numbers and never a picture, so it is cheap to keep.
import { ink, lightness, readable, shade, strength } from './palette';

export interface Design {
  v: 1;
  seed: number;
  /** Four main colours of the cover. */
  colours: string[];
  /** Paper colour of the generated sides, text on it, and one accent that can be read there. */
  ground: string;
  ink: string;
  accent: string;
  /** Which of the layouts in `paint.ts` to use. */
  back: number;
  poster: number;
  label: number;
  /** Which part of the cover the inside shows enlarged. */
  crop: [number, number];
}

/** A stable number for a text (FNV-1a). */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return h >>> 0;
}
/** The same seed always gives the same row of numbers (mulberry32). */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function design(seed: number, colours: string[]): Design {
  const next = random(seed), pick = (n: number) => Math.floor(next() * n);
  // Paper is a calm version of a main colour, dark or light like the cover itself.
  const main = colours[pick(2)], light = lightness(colours[0]) > 0.62;
  const ground = shade(main, light ? 0.9 : 0.24 + next() * 0.1);
  const loud = [...colours].sort((a, b) => strength(b) - strength(a))[0];
  return {
    v: 1, seed, colours, ground, ink: ink(ground), accent: readable(loud, ground),
    back: pick(4), poster: pick(4), label: pick(3), crop: [next(), next()],
  };
}

export function isDesign(x: unknown): x is Design {
  const d = x as Design;
  const colour = (c: unknown) => typeof c === 'string' && /^#[0-9a-f]{6}$/.test(c);
  return !!d && d.v === 1 && Number.isFinite(d.seed) && Array.isArray(d.colours) && d.colours.length === 4 && [...d.colours, d.ground, d.ink, d.accent].every(colour)
    && [d.back, d.poster, d.label].every(Number.isInteger) && Array.isArray(d.crop);
}
